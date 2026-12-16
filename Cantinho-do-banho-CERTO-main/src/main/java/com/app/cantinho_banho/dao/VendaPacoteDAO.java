/*
 * Click nbfs://nbhost/SystemFileSystem/Templates/Licenses/license-default.txt to change this license
 * Click nbfs://nbhost/SystemFileSystem/Templates/Classes/Class.java to edit this template
 */
package com.app.cantinho_banho.dao;

import com.app.cantinho_banho.model.VendaPacote;
import com.app.cantinho_banho.model.VendaPacoteServico;
import java.util.List;
import javax.persistence.EntityManager;
import javax.persistence.NoResultException;

public class VendaPacoteDAO {

    public void salvar(VendaPacote venda) {
        EntityManager em = JPAUtil.getEntityManager();
        try {
            em.getTransaction().begin();
            em.persist(venda);
            em.getTransaction().commit();
        } catch (Exception e) {
            if (em.getTransaction().isActive()) {
                em.getTransaction().rollback();
            }
            throw e;
        } finally {
            em.close();
        }
    }

    public List<VendaPacote> listarTodas() {
        EntityManager em = JPAUtil.getEntityManager();
        try {
            // Faz o JOIN com Cliente e Pacote para trazer os nomes para o relatório
            return em.createQuery(
                    "SELECT DISTINCT v FROM VendaPacote v JOIN FETCH v.cliente JOIN FETCH v.pacote JOIN FETCH v.pet "
                    + "LEFT JOIN FETCH v.saldos s LEFT JOIN FETCH s.servico ORDER BY v.dataVenda DESC",
                    VendaPacote.class
            ).getResultList();
        } finally {
            em.close();
        }
    }

    // 🟢 Método para atualizar o saldo de sessões após o uso
    public void atualizar(VendaPacote venda) {
        EntityManager em = JPAUtil.getEntityManager();
        try {
            em.getTransaction().begin();
            em.merge(venda);
            em.getTransaction().commit();
        } catch (Exception e) {
            if (em.getTransaction().isActive()) {
                em.getTransaction().rollback();
            }
            throw e;
        } finally {
            em.close();
        }
    }

    // Atualiza só o saldo de sessões de um serviço específico (evita reenviar a venda inteira)
    public void atualizarSaldo(VendaPacoteServico saldo) {
        EntityManager em = JPAUtil.getEntityManager();
        try {
            em.getTransaction().begin();
            em.merge(saldo);
            em.getTransaction().commit();
        } catch (Exception e) {
            if (em.getTransaction().isActive()) {
                em.getTransaction().rollback();
            }
            throw e;
        } finally {
            em.close();
        }
    }

    /**
     * Acha o saldo de sessões (de um serviço específico) mais antigo do PET
     * que ainda tenha sessões restantes — usado para descontar sessão ao concluir
     * um agendamento pago com pacote. Pacotes agora pertencem a um pet específico,
     * não ao cliente como um todo — dois pets do mesmo dono têm saldos independentes.
     */
    public VendaPacoteServico buscarSaldoAtivo(Long petId, Long servicoId) {
        EntityManager em = JPAUtil.getEntityManager();
        try {
            return em.createQuery(
                    "SELECT s FROM VendaPacoteServico s "
                    + "WHERE s.vendaPacote.pet.id = :petId "
                    + "AND s.servico.id = :servicoId "
                    + "AND s.sessoesRestantes > 0 "
                    + "ORDER BY s.vendaPacote.dataVenda ASC", VendaPacoteServico.class)
                    .setParameter("petId", petId)
                    .setParameter("servicoId", servicoId)
                    .setMaxResults(1)
                    .getSingleResult();
        } catch (NoResultException e) {
            return null;
        } finally {
            em.close();
        }
    }

    /**
     * Verifica se este PET já possui uma venda ativa (com sessões restantes) do
     * MESMO pacote — usado para evitar vender o mesmo plano duas vezes pro mesmo
     * pet enquanto o anterior ainda não foi todo utilizado. Outro pet do mesmo
     * cliente pode ter o mesmo pacote normalmente, com saldo independente.
     */
    public VendaPacote buscarVendaAtivaPorPacote(Long petId, Long pacoteId) {
        EntityManager em = JPAUtil.getEntityManager();
        try {
            List<VendaPacote> resultado = em.createQuery(
                    "SELECT DISTINCT v FROM VendaPacote v LEFT JOIN FETCH v.saldos s "
                    + "WHERE v.pet.id = :petId AND v.pacote.id = :pacoteId "
                    + "ORDER BY v.dataVenda ASC", VendaPacote.class)
                    .setParameter("petId", petId)
                    .setParameter("pacoteId", pacoteId)
                    .getResultList();

            for (VendaPacote v : resultado) {
                if (v.getSessoesRestantesTotal() > 0) {
                    return v;
                }
            }
            return null;
        } finally {
            em.close();
        }
    }

    public List<VendaPacote> listarTodosPorCliente(Long clienteId) {
        EntityManager em = JPAUtil.getEntityManager();
        try {
            List<VendaPacote> todas = em.createQuery(
                    "SELECT DISTINCT v FROM VendaPacote v JOIN FETCH v.pacote p JOIN FETCH v.pet "
                    + "LEFT JOIN FETCH v.saldos s LEFT JOIN FETCH s.servico "
                    + "WHERE v.cliente.id = :cId ORDER BY v.dataVenda ASC", VendaPacote.class)
                    .setParameter("cId", clienteId)
                    .getResultList();

            // Pacote.itens e VendaPacote.saldos são duas coleções "bag" (List sem ordenação);
            // o Hibernate não permite buscar as duas juntas (JOIN FETCH) na mesma consulta
            // (MultipleBagFetchException). Por isso os itens do pacote são carregados numa
            // segunda consulta, ainda com o mesmo EntityManager aberto — como as entidades já
            // estão no contexto de persistência, o Pacote ganha sua coleção "itens" inicializada
            // antes do EntityManager fechar, evitando LazyInitializationException depois.
            if (!todas.isEmpty()) {
                List<Long> pacoteIds = todas.stream()
                        .map(v -> v.getPacote().getId())
                        .distinct()
                        .collect(java.util.stream.Collectors.toList());

                em.createQuery(
                        "SELECT DISTINCT p FROM Pacote p LEFT JOIN FETCH p.itens WHERE p.id IN :ids",
                        com.app.cantinho_banho.model.Pacote.class)
                        .setParameter("ids", pacoteIds)
                        .getResultList();
            }

            return todas;
        } finally {
            em.close();
        }
    }

    public void excluir(Long id) {
        EntityManager em = JPAUtil.getEntityManager();
        try {
            em.getTransaction().begin();

            // Agendamentos que já usaram esse pacote são histórico real do serviço prestado
            // e não podem ser apagados junto — só desvinculamos a referência ao pacote antes
            // de excluir a venda, senão a constraint de chave estrangeira bloqueia o delete.
            em.createQuery("UPDATE Agendamento a SET a.vendaPacote = null WHERE a.vendaPacote.id = :id")
                    .setParameter("id", id)
                    .executeUpdate();

            VendaPacote venda = em.find(VendaPacote.class, id);
            if (venda != null) {
                em.remove(venda);
            }
            em.getTransaction().commit();
        } catch (Exception e) {
            if (em.getTransaction().isActive()) {
                em.getTransaction().rollback();
            }
            throw e;
        } finally {
            em.close();
        }
    }

    public VendaPacote buscarPorId(Long id) {
        EntityManager em = JPAUtil.getEntityManager();
        try {
            return em.createQuery(
                    "SELECT DISTINCT v FROM VendaPacote v JOIN FETCH v.pacote "
                    + "LEFT JOIN FETCH v.saldos s LEFT JOIN FETCH s.servico WHERE v.id = :id", VendaPacote.class)
                    .setParameter("id", id)
                    .getResultStream()
                    .findFirst()
                    .orElse(null);
        } finally {
            em.close();
        }
    }
}
