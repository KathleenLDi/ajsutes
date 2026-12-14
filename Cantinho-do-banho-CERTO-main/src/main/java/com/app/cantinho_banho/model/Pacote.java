package com.app.cantinho_banho.model;

import java.io.Serializable;
import java.util.ArrayList;
import java.util.List;
import javax.persistence.CascadeType;
import javax.persistence.Entity;
import javax.persistence.GeneratedValue;
import javax.persistence.GenerationType;
import javax.persistence.Id;
import javax.persistence.OneToMany;

@Entity
public class Pacote implements Serializable {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String nome;

    private Integer validadeDias;

    private Double valor;

    // Um pacote pode incluir vários serviços, cada um com sua própria quantidade de sessões
    // (ex: Banho 4x + Tosa 2x + Massagem 1x).
    @OneToMany(mappedBy = "pacote", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<PacoteServico> itens = new ArrayList<>();

    public Pacote() {
    }

    // ================= GETTERS E SETTERS =================
    public Long getId() {
        return id;
    }

    public String getNome() {
        return nome;
    }

    public void setNome(String nome) {
        this.nome = nome;
    }

    public Integer getValidadeDias() {
        return validadeDias;
    }

    public void setValidadeDias(Integer validadeDias) {
        this.validadeDias = validadeDias;
    }

    public Double getValor() {
        return valor;
    }

    public void setValor(Double valor) {
        this.valor = valor;
    }

    public List<PacoteServico> getItens() {
        return itens;
    }

    public void setItens(List<PacoteServico> itens) {
        this.itens = itens;
    }

    // Soma as sessões de todos os serviços do pacote — útil para telas que só querem o total
    public int getQuantidadeSessoesTotal() {
        int total = 0;
        for (PacoteServico item : itens) {
            if (item.getQuantidadeSessoes() != null) {
                total += item.getQuantidadeSessoes();
            }
        }
        return total;
    }
}
