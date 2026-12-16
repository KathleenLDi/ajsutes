package com.app.cantinho_banho.dao;

import com.app.cantinho_banho.model.Fornecedor;
import java.util.List;
import javax.persistence.EntityManager;

public class FornecedorDAO {

    public void salvar(Fornecedor fornecedor) {
        EntityManager em = JPAUtil.getEntityManager();

        try {
            em.getTransaction().begin();
            if (fornecedor.getId() == null) {
                em.persist(fornecedor);
            } else {
                em.merge(fornecedor);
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

    public List<Fornecedor> listarTodos() {
        EntityManager em = JPAUtil.getEntityManager();
        try {
            return em.createQuery("SELECT f FROM Fornecedor f WHERE f.ativo = true", Fornecedor.class).getResultList();
        } finally {
            em.close();
        }
    }

    public Fornecedor buscarPorId(Long id) {
        EntityManager em = JPAUtil.getEntityManager();
        try {
            return em.find(Fornecedor.class, id);
        } finally {
            em.close();
        }
    }

    public void atualizar(Fornecedor fornecedor) {
        EntityManager em = JPAUtil.getEntityManager();
        try {
            em.getTransaction().begin();
            em.merge(fornecedor);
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

    public void excluir(Long id) {
        EntityManager em = JPAUtil.getEntityManager();
        try {
            em.getTransaction().begin();
            Fornecedor fornecedor = em.find(Fornecedor.class, id);
            if (fornecedor != null) {
                // Desvincula produtos que referenciam este fornecedor para evitar violação de FK
                em.createQuery("UPDATE Produto p SET p.fornecedor = null WHERE p.fornecedor.id = :fId")
                        .setParameter("fId", id)
                        .executeUpdate();
                em.remove(fornecedor);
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
