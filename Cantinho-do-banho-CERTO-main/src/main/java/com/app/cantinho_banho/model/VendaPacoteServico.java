package com.app.cantinho_banho.model;

import java.io.Serializable;
import javax.persistence.Entity;
import javax.persistence.GeneratedValue;
import javax.persistence.GenerationType;
import javax.persistence.Id;
import javax.persistence.JoinColumn;
import javax.persistence.ManyToOne;

/**
 * Saldo de sessões de UM serviço dentro de UMA venda de pacote específica.
 * Uma VendaPacote (a compra) tem uma lista destes — um por serviço incluído
 * no pacote comprado — para controlar quantas sessões de CADA serviço ainda
 * restam para aquele cliente.
 */
@Entity
public class VendaPacoteServico implements Serializable {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "venda_pacote_id")
    private VendaPacote vendaPacote;

    @ManyToOne
    @JoinColumn(name = "servico_id")
    private Servico servico;

    private Integer sessoesTotais;

    private Integer sessoesRestantes;

    public VendaPacoteServico() {
    }

    public Long getId() {
        return id;
    }

    public VendaPacote getVendaPacote() {
        return vendaPacote;
    }

    public void setVendaPacote(VendaPacote vendaPacote) {
        this.vendaPacote = vendaPacote;
    }

    public Servico getServico() {
        return servico;
    }

    public void setServico(Servico servico) {
        this.servico = servico;
    }

    public Integer getSessoesTotais() {
        return sessoesTotais;
    }

    public void setSessoesTotais(Integer sessoesTotais) {
        this.sessoesTotais = sessoesTotais;
    }

    public Integer getSessoesRestantes() {
        return sessoesRestantes;
    }

    public void setSessoesRestantes(Integer sessoesRestantes) {
        this.sessoesRestantes = sessoesRestantes;
    }
}
