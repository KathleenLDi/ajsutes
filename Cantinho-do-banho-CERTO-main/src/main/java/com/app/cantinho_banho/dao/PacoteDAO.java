package com.app.cantinho_banho.dao;

import com.app.cantinho_banho.model.Pacote;
import java.util.List;
import javax.persistence.EntityManager;

public class PacoteDAO {

    public void salvar(Pacote pacote) {
        EntityManager em = JPAUtil.getEntityManager();
        try {
            em.getTransaction().begin();
            em.merge(pacote);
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

    public Pacote buscarPorId(Long id) {
        EntityManager em = JPAUtil.getEntityManager();
        try {
            return em.createQuery(
                    "SELECT DISTINCT p FROM Pacote p LEFT JOIN FETCH p.itens i LEFT JOIN FETCH i.servico WHERE p.id = :id",
                    Pacote.class)
                    .setParameter("id", id)
                    .getResultStream()
                    .findFirst()
                    .orElse(null);
        } finally {
            em.close();
        }
    }

    public List<Pacote> listarTodos() {
        EntityManager em = JPAUtil.getEntityManager();
        try {
            return em.createQuery(
                    "SELECT DISTINCT p FROM Pacote p LEFT JOIN FETCH p.itens i LEFT JOIN FETCH i.servico",
                    Pacote.class)
                    .getResultList();
        } finally {
            em.close();
        }
    }

    public void excluir(Long id) throws Exception {
        EntityManager em = JPAUtil.getEntityManager();
        try {
            em.getTransaction().begin();

            Pacote pacote = em.find(Pacote.class, id);
            if (pacote == null) {
                throw new Exception("Pacote não encontrado.");
            }

            List<Long> vendaIds = em.createQuery(
                    "SELECT v.id FROM VendaPacote v WHERE v.pacote.id = :pacoteId", Long.class)
                    .setParameter("pacoteId", id)
                    .getResultList();

            int clientesAfetados = vendaIds.size();

            if (!vendaIds.isEmpty()) {
                // Mantém o histórico de serviços já realizados, só desvincula do pacote que será excluído
                em.createQuery("UPDATE Agendamento a SET a.vendaPacote = null WHERE a.vendaPacote.id IN :vendaIds")
                        .setParameter("vendaIds", vendaIds)
                        .executeUpdate();

                em.createQuery("DELETE FROM VendaPacoteServico s WHERE s.vendaPacote.id IN :vendaIds")
                        .setParameter("vendaIds", vendaIds)
                        .executeUpdate();

                em.createQuery("DELETE FROM VendaPacote v WHERE v.id IN :vendaIds")
                        .setParameter("vendaIds", vendaIds)
                        .executeUpdate();
            }

            em.remove(pacote);

            em.getTransaction().commit();

            System.out.println("Pacote excluído. " + clientesAfetados + " venda(s) de cliente(s) foram canceladas.");

        } catch (Exception e) {
            if (em.getTransaction().isActive()) {
                em.getTransaction().rollback();
            }
            throw new Exception("Erro ao tentar excluir o pacote no banco de dados: " + e.getMessage());
        } finally {
            em.close();
        }
    }
}
