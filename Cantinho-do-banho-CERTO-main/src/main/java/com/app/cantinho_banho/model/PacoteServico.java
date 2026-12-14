package com.app.cantinho_banho.model;

import java.io.Serializable;
import javax.persistence.Entity;
import javax.persistence.GeneratedValue;
import javax.persistence.GenerationType;
import javax.persistence.Id;
import javax.persistence.JoinColumn;
import javax.persistence.ManyToOne;

/**
 * Um "item de linha" dentro de um Pacote: qual Serviço está incluído e quantas
 * sessões desse serviço o pacote oferece. Um Pacote pode ter vários destes,
 * permitindo combinações como "Banho (4) + Tosa (2) + Massagem (1)".
 */
@Entity
public class PacoteServico implements Serializable {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "pacote_id")
    private Pacote pacote;

    @ManyToOne
    @JoinColumn(name = "servico_id")
    private Servico servico;

    private Integer quantidadeSessoes;

    public PacoteServico() {
    }

    public Long getId() {
        return id;
    }

    public Pacote getPacote() {
        return pacote;
    }

    public void setPacote(Pacote pacote) {
        this.pacote = pacote;
    }

    public Servico getServico() {
        return servico;
    }

    public void setServico(Servico servico) {
        this.servico = servico;
    }

    public Integer getQuantidadeSessoes() {
        return quantidadeSessoes;
    }

    public void setQuantidadeSessoes(Integer quantidadeSessoes) {
        this.quantidadeSessoes = quantidadeSessoes;
    }
}
