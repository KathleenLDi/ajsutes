package com.app.cantinho_banho.dao;

import com.app.cantinho_banho.model.Pet;
import javax.persistence.EntityManager;
import javax.persistence.NoResultException;

public class PetDAO {

    public Pet salvarOuAtualizar(Pet pet) {
        EntityManager em = JPAUtil.getEntityManager();
        try {
            em.getTransaction().begin();
            Pet gerenciado = em.merge(pet);
            em.getTransaction().commit();
            return gerenciado;
        } catch (Exception e) {
            if (em.getTransaction().isActive()) {
                em.getTransaction().rollback();
            }
            return null;
        } finally {
            em.close();
        }
    }

    public Pet buscarPorId(Long id) {
        EntityManager em = JPAUtil.getEntityManager();
        try {
            Pet petEncontrado = em.find(Pet.class, id);
            return petEncontrado;
        } finally {
            em.close();
        }
    }

    public Pet buscarPorNomeEDono(String nomePet, Long idDono) {
        EntityManager em = JPAUtil.getEntityManager();
        try {
            return em.createQuery(
                    "SELECT p FROM Pet p WHERE p.nome = :pNome AND p.dono.id = :pDonoId",
                    Pet.class)
                    .setParameter("pNome", nomePet)
                    .setParameter("pDonoId", idDono)
                    .setMaxResults(1)
                    .getSingleResult();
        } catch (NoResultException e) {
            // Se o dono não tiver nenhum pet com esse nome, retorna null
            return null;
        } finally {
            em.close();
        }
    }

    public void remover(Long id) {
        EntityManager em = JPAUtil.getEntityManager();
        try {
            em.getTransaction().begin();

            // Remove os agendamentos/histórico deste pet antes, para não violar a FK
            em.createQuery("DELETE FROM Agendamento a WHERE a.pet.id = :pId")
                    .setParameter("pId", id)
                    .executeUpdate();

            // Remove saldos e vendas de pacotes vinculados a este pet antes de remover o pet
            em.createQuery("DELETE FROM VendaPacoteServico s WHERE s.vendaPacote.id IN (SELECT v.id FROM VendaPacote v WHERE v.pet.id = :pId)")
                    .setParameter("pId", id)
                    .executeUpdate();

            em.createQuery("DELETE FROM VendaPacote v WHERE v.pet.id = :pId")
                    .setParameter("pId", id)
                    .executeUpdate();

            Pet pet = em.find(Pet.class, id);
            if (pet != null) {
                em.remove(pet);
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
