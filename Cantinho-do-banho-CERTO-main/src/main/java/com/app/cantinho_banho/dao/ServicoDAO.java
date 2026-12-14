package com.app.cantinho_banho.dao;

import com.app.cantinho_banho.model.Servico;
import java.util.List;
import javax.persistence.EntityManager;

public class ServicoDAO {

    public void salvar(Servico servico) {
        EntityManager em = JPAUtil.getEntityManager();
        try {
            em.getTransaction().begin();
            em.persist(servico);
            em.getTransaction().commit();
        } catch (Exception e) {
            em.getTransaction().rollback();
            throw e;
        } finally {
            em.close();
        }
    }

    public void atualizar(Servico servico) {
        EntityManager em = JPAUtil.getEntityManager();
        try {
            em.getTransaction().begin();
            em.merge(servico);
            em.getTransaction().commit();
        } catch (Exception e) {
            em.getTransaction().rollback();
            throw e;
        } finally {
            em.close();
        }
    }

    public Servico buscarPorId(Long id) {
        EntityManager em = JPAUtil.getEntityManager();
        try {
            return em.find(Servico.class, id);
        } finally {
            em.close();
        }
    }

    public List<Servico> listarTodos() {
        EntityManager em = JPAUtil.getEntityManager();
        try {
            return em.createQuery("FROM Servico ORDER BY nome", Servico.class).getResultList();
        } finally {
            em.close();
        }
    }

    public void excluir(Long id) throws Exception {
        EntityManager em = JPAUtil.getEntityManager();
        try {
            em.getTransaction().begin();

            Servico servico = em.find(Servico.class, id);
            if (servico == null) {
                throw new Exception("Serviço não encontrado.");
            }

            // Não apaga silenciosamente um serviço que já tem agendamentos ou está
            // incluso em algum pacote — isso quebraria o histórico/definição existente.
            // Em vez disso avisa o usuário para remover essas referências primeiro.
            long qtdAgendamentos = em.createQuery(
                    "SELECT COUNT(a) FROM Agendamento a WHERE a.servico.id = :id", Long.class)
                    .setParameter("id", id)
                    .getSingleResult();

            long qtdPacotes = em.createQuery(
                    "SELECT COUNT(p) FROM PacoteServico p WHERE p.servico.id = :id", Long.class)
                    .setParameter("id", id)
                    .getSingleResult();

            if (qtdAgendamentos > 0 || qtdPacotes > 0) {
                throw new Exception("Este serviço não pode ser excluído porque já está em uso"
                        + (qtdAgendamentos > 0 ? " em " + qtdAgendamentos + " agendamento(s)" : "")
                        + (qtdPacotes > 0 ? (qtdAgendamentos > 0 ? " e" : "") + " em " + qtdPacotes + " pacote(s)" : "")
                        + ". Remova essas referências antes de excluir o serviço.");
            }

            em.remove(servico);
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
