package com.app.cantinho_banho.dao;

import com.app.cantinho_banho.model.Cliente;
import com.app.cantinho_banho.model.Usuario;
import java.util.List;
import javax.persistence.EntityManager;

public class ClienteDAO {

    public void atualizar(Cliente cliente) {
        EntityManager em = JPAUtil.getEntityManager();
        try {
            em.getTransaction().begin();
            em.merge(cliente);
            em.getTransaction().commit();
        } catch (Exception e) {
            em.getTransaction().rollback();
            throw e;
        } finally {
            em.close();
        }
    }

    public Cliente buscarPorId(Long id) {
        EntityManager em = JPAUtil.getEntityManager();
        try {
            Cliente clienteEncontrado = em.find(Cliente.class, id);
            return clienteEncontrado;
        } finally {
            em.close();
        }
    }

    public Long buscarIdPorTelefoneENome(String telefone, String nome) {
        EntityManager em = JPAUtil.getEntityManager(); //
        try {
            return em.createQuery("SELECT c.id FROM Cliente c WHERE c.telefone = :pTelefone AND c.nome = :pNome", Long.class)
                    .setParameter("pTelefone", telefone)
                    .setParameter("pNome", nome)
                    .getSingleResult();
        } catch (Exception e) {
            return null;
        } finally {
            em.close();
        }
    }

    public Long existeTelefone(String telefone) {
        EntityManager em = JPAUtil.getEntityManager();
        try {
            // Agora fazemos um SELECT no ID do cliente em vez de contar
            return em.createQuery("SELECT c.id FROM Cliente c WHERE c.telefone = :pTelefone", Long.class)
                    .setParameter("pTelefone", telefone)
                    .setMaxResults(1) // Garante que traz apenas 1 resultado, evitando erros de duplicidade
                    .getSingleResult();
        } catch (Exception e) {
            // Se não encontrar o telefone, cai no catch e retorna nulo
            return null;
        } finally {
            em.close();
        }
    }

    public Cliente salvar(Cliente cliente) {
        EntityManager em = JPAUtil.getEntityManager();
        try {
            em.getTransaction().begin();
            Cliente gerenciado = em.merge(cliente);
            em.getTransaction().commit();
            return gerenciado;
        } catch (Exception e) {
            if (em.getTransaction().isActive()) {
                em.getTransaction().rollback();
            }
            throw e; // 🟢 ESSENCIAL: Joga o erro para a Servlet tratar!
        } finally {
            em.close();
        }
    }

    /** CPF já guardado no cadastro de OUTRO cliente (o próprio é ignorado). */
    public boolean existeCpfEmOutroCliente(String cpf, Long idAtual) {
        return contar("cpf", cpf, idAtual) > 0;
    }

    /** E-mail já guardado no cadastro de OUTRO cliente (o próprio é ignorado). */
    public boolean existeEmailEmOutroCliente(String email, Long idAtual) {
        return contar("email", email, idAtual) > 0;
    }

    private long contar(String campo, String valor, Long idAtual) {
        EntityManager em = JPAUtil.getEntityManager();
        try {
            return em.createQuery("SELECT COUNT(c) FROM Cliente c WHERE LOWER(c." + campo + ") = :v AND c.id <> :id", Long.class)
                    .setParameter("v", valor.toLowerCase())
                    .setParameter("id", idAtual)
                    .getSingleResult();
        } finally {
            em.close();
        }
    }

    public void remover(Long id) {
        EntityManager em = JPAUtil.getEntityManager();
        try {
            em.getTransaction().begin();

            List<Long> petIds = em.createQuery("SELECT p.id FROM Pet p WHERE p.dono.id = :cId", Long.class)
                    .setParameter("cId", id)
                    .getResultList();

            if (!petIds.isEmpty()) {
                em.createQuery("DELETE FROM Agendamento a WHERE a.pet.id IN :petIds")
                        .setParameter("petIds", petIds)
                        .executeUpdate();
            }

            // Uma consulta DELETE em lote não aciona o cascade do JPA (isso só acontece
            // via EntityManager.remove()) — por isso os "saldos" (VendaPacoteServico) de
            // cada venda de pacote deste cliente precisam ser apagados manualmente ANTES
            // da própria venda, senão a exclusão da venda viola a chave estrangeira.
            List<Long> vendaPacoteIds = em.createQuery(
                    "SELECT v.id FROM VendaPacote v WHERE v.cliente.id = :cId", Long.class)
                    .setParameter("cId", id)
                    .getResultList();

            if (!vendaPacoteIds.isEmpty()) {
                em.createQuery("DELETE FROM VendaPacoteServico s WHERE s.vendaPacote.id IN :vendaPacoteIds")
                        .setParameter("vendaPacoteIds", vendaPacoteIds)
                        .executeUpdate();

                em.createQuery("DELETE FROM VendaPacote v WHERE v.id IN :vendaPacoteIds")
                        .setParameter("vendaPacoteIds", vendaPacoteIds)
                        .executeUpdate();
            }

            // Mantém as vendas manuais no financeiro, mas solta a referência antes
            // de excluir o cliente para não violar a chave estrangeira.
            em.createQuery("UPDATE Venda v SET v.cliente = null WHERE v.cliente.id = :cId")
                    .setParameter("cId", id)
                    .executeUpdate();

            em.createQuery("DELETE FROM Pet p WHERE p.dono.id = :cId")
                    .setParameter("cId", id)
                    .executeUpdate();

            Cliente cliente = em.find(Cliente.class, id);
            if (cliente != null) {
                em.remove(cliente);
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

    public List<Cliente> listarTodos() {
        EntityManager em = JPAUtil.getEntityManager();
        try {
            return em.createQuery("SELECT DISTINCT c FROM Cliente c LEFT JOIN FETCH c.pets ORDER BY c.nome ASC", Cliente.class)
                    .getResultList();
        } finally {
            em.close();
        }
    }

    public void criarAcessoEVincular(Cliente cliente, Usuario usuario) {
        EntityManager em = JPAUtil.getEntityManager();
        try {
            em.getTransaction().begin();

            em.persist(usuario);

            cliente.setUsuario(usuario);
            em.merge(cliente);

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

    public boolean temUsuario(Long clienteId) {
        EntityManager em = JPAUtil.getEntityManager();
        try {
            // Conta quantos clientes com este ID possuem a coluna usuario_id preenchida
            Long quantidade = em.createQuery(
                    "SELECT COUNT(c) FROM Cliente c WHERE c.id = :pId AND c.usuario IS NOT NULL", Long.class)
                    .setParameter("pId", clienteId)
                    .getSingleResult();

            return quantidade > 0;
        } catch (Exception e) {
            return false;
        } finally {
            em.close();
        }
    }

    public Cliente buscarDuplicadoSemUsuario(String nome, String telefone, Long idAtual) {
        EntityManager em = JPAUtil.getEntityManager();
        try {
            String jpql = "SELECT c FROM Cliente c WHERE c.nome = :nome AND c.telefone = :telefone "
                    + "AND c.usuario IS NULL AND c.id <> :idAtual";
            return em.createQuery(jpql, Cliente.class)
                    .setParameter("nome", nome)
                    .setParameter("telefone", telefone)
                    .setParameter("idAtual", idAtual)
                    .getResultList()
                    .stream()
                    .findFirst()
                    .orElse(null);
        } finally {
            em.close();
        }
    }

    public void fundirClientes(Cliente origem, Cliente destino) {
        EntityManager em = JPAUtil.getEntityManager();
        try {
            em.getTransaction().begin();

            em.createQuery("UPDATE Pet p SET p.dono = :destino WHERE p.dono = :origem")
                    .setParameter("destino", destino)
                    .setParameter("origem", origem)
                    .executeUpdate();

            // 2. Remove o registro duplicado (agora sem pets vinculados)
            Cliente paraRemover = em.find(Cliente.class, origem.getId());
            if (paraRemover != null) {
                em.remove(paraRemover);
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
}
