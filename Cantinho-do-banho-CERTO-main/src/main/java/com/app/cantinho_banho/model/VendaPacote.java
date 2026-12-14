package com.app.cantinho_banho.model;

import java.io.Serializable;
import java.util.ArrayList;
import java.util.List;
import javax.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "vendas_pacotes")
public class VendaPacote implements Serializable {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "cliente_id", nullable = false)
    private Cliente cliente;

    // Cada pacote comprado é sempre de UM pet específico do cliente — dois pets do
    // mesmo dono podem ter pacotes diferentes (ou o mesmo pacote, cada um com seu saldo).
    @ManyToOne
    @JoinColumn(name = "pet_id", nullable = false)
    private Pet pet;

    @ManyToOne
    @JoinColumn(name = "pacote_id", nullable = false)
    private Pacote pacote;

    private LocalDateTime dataVenda;
    private Double valorPago;
    private String formaPagamento;

    // Saldo de sessões restantes, um por serviço incluído no pacote comprado.
    @OneToMany(mappedBy = "vendaPacote", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<VendaPacoteServico> saldos = new ArrayList<>();

    public Long getId() {
        return id;
    }

    public Cliente getCliente() {
        return cliente;
    }

    public void setCliente(Cliente cliente) {
        this.cliente = cliente;
    }

    public Pet getPet() {
        return pet;
    }

    public void setPet(Pet pet) {
        this.pet = pet;
    }

    public Pacote getPacote() {
        return pacote;
    }

    public void setPacote(Pacote pacote) {
        this.pacote = pacote;
    }

    public LocalDateTime getDataVenda() {
        return dataVenda;
    }

    public void setDataVenda(LocalDateTime dataVenda) {
        this.dataVenda = dataVenda;
    }

    public Double getValorPago() {
        return valorPago;
    }

    public void setValorPago(Double valorPago) {
        this.valorPago = valorPago;
    }

    public String getFormaPagamento() {
        return formaPagamento;
    }

    public void setFormaPagamento(String formaPagamento) {
        this.formaPagamento = formaPagamento;
    }

    public List<VendaPacoteServico> getSaldos() {
        return saldos;
    }

    public void setSaldos(List<VendaPacoteServico> saldos) {
        this.saldos = saldos;
    }

    // Soma dos saldos restantes de todos os serviços — útil para telas que só querem o total
    public int getSessoesRestantesTotal() {
        int total = 0;
        for (VendaPacoteServico saldo : saldos) {
            if (saldo.getSessoesRestantes() != null) {
                total += saldo.getSessoesRestantes();
            }
        }
        return total;
    }

    // Acha o saldo de um serviço específico dentro desta venda (ou null se o pacote não o inclui)
    public VendaPacoteServico getSaldoDoServico(Long servicoId) {
        for (VendaPacoteServico saldo : saldos) {
            if (saldo.getServico() != null && saldo.getServico().getId().equals(servicoId)) {
                return saldo;
            }
        }
        return null;
    }

    /**
     * Monta uma nova venda de pacote já com um saldo de sessões para CADA
     * serviço incluído no pacote (ex: 4 banhos + 2 tosas), cada um com seu
     * próprio contador independente.
     */
    public static VendaPacote novaVenda(Cliente cliente, Pet pet, Pacote pacote, LocalDateTime dataVenda,
            Double valorPago, String formaPagamento) {
        VendaPacote venda = new VendaPacote();
        venda.setCliente(cliente);
        venda.setPet(pet);
        venda.setPacote(pacote);
        venda.setDataVenda(dataVenda);
        venda.setValorPago(valorPago != null ? valorPago : pacote.getValor());
        venda.setFormaPagamento(formaPagamento != null && !formaPagamento.trim().isEmpty()
                ? formaPagamento : "Não Informado");

        for (PacoteServico item : pacote.getItens()) {
            VendaPacoteServico saldo = new VendaPacoteServico();
            saldo.setVendaPacote(venda);
            saldo.setServico(item.getServico());
            saldo.setSessoesTotais(item.getQuantidadeSessoes());
            saldo.setSessoesRestantes(item.getQuantidadeSessoes());
            venda.getSaldos().add(saldo);
        }

        return venda;
    }
}
