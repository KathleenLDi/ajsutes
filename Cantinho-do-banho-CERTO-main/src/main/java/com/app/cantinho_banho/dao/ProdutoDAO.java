package com.app.cantinho_banho.dao;

import com.app.cantinho_banho.model.Produto;
import java.util.List;
import javax.persistence.EntityManager;

public class ProdutoDAO {

    public void salvar(Produto produto) {
        EntityManager em = JPAUtil.getEntityManager();
        try {
            em.getTransaction().begin();
            if (produto.getId() == null) {
                em.persist(produto);
            } else {
                em.merge(produto);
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

    public List<Produto> listarTodos() {
        EntityManager em = JPAUtil.getEntityManager();
        try {
            return em.createQuery("SELECT p FROM Produto p", Produto.class).getResultList();
        } finally {
            em.close();
        }
    }

    public Produto buscarPorId(Long id) {
        EntityManager em = JPAUtil.getEntityManager();
        try {
            return em.find(Produto.class, id);
        } finally {
            em.close();
        }
    }

    public void excluir(Long produtoId) throws Exception {
        EntityManager em = JPAUtil.getEntityManager();
        try {
            em.getTransaction().begin();

            Produto produto = em.find(Produto.class, produtoId);
            if (produto == null) {
                throw new Exception("Produto não encontrado.");
            }

            // Mantém o histórico de vendas já registradas, só desvincula do produto que será excluído
            em.createQuery("UPDATE Venda v SET v.produto = null WHERE v.produto.id = :produtoId")
                    .setParameter("produtoId", produtoId)
                    .executeUpdate();

            // Remove o registro de estoque vinculado a este produto, se existir
            em.createQuery("DELETE FROM Estoque e WHERE e.produto.id = :produtoId")
                    .setParameter("produtoId", produtoId)
                    .executeUpdate();

            em.remove(produto);

            em.getTransaction().commit();
        } catch (Exception e) {
            if (em.getTransaction().isActive()) {
                em.getTransaction().rollback();
            }
            throw new Exception("Erro ao tentar excluir o produto no banco de dados: " + e.getMessage());
        } finally {
            em.close();
        }
    }
}
