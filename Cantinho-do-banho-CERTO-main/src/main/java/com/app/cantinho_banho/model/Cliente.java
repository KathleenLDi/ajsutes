package com.app.cantinho_banho.model;

import java.io.Serializable;
import java.util.List;
import javax.persistence.CascadeType;
import javax.persistence.Column;
import javax.persistence.Entity;
import javax.persistence.GeneratedValue;
import javax.persistence.GenerationType;
import javax.persistence.Id;
import javax.persistence.JoinColumn;
import javax.persistence.OneToMany;
import javax.persistence.OneToOne;

@Entity
public class Cliente implements Serializable {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false)
    private String nome;
    @Column(nullable = false)
    private String telefone;

    // Contato do cliente: não exige login. Quando o cliente tem Usuario (acesso), os dois ficam sincronizados.
    @Column(length = 14)
    private String cpf;
    private String email;

    @OneToMany(mappedBy = "dono")
    private List<Pet> pets;

    @OneToOne(cascade = CascadeType.ALL, orphanRemoval = true)
    @JoinColumn(name = "usuario_id", nullable = true)
    private Usuario usuario;

    @OneToOne(cascade = CascadeType.ALL)
    @JoinColumn(name = "endereco_id")
    private Endereco endereco;

    // Diferencia clientes cadastrados manualmente pela equipe (tela "Clientes Cadastrados")
    // dos clientes criados automaticamente a partir de um agendamento vindo do site.
    // Padrão "true" para não esconder os clientes que já existiam na base antes deste campo.
    @Column(name = "cadastrado_manualmente", columnDefinition = "boolean default true")
    private boolean cadastradoManualmente = true;

    public Cliente() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getNome() {
        return nome;
    }

    public void setNome(String nome) {
        this.nome = nome;
    }

    public String getTelefone() {
        return telefone;
    }

    public void setTelefone(String telefone) {
        this.telefone = telefone;
    }

    public List<Pet> getPets() {
        return pets;
    }

    public void setPets(List<Pet> pets) {
        this.pets = pets;
    }

    public String getCpf() {
        return cpf;
    }

    public void setCpf(String cpf) {
        this.cpf = cpf;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public Usuario getUsuario() {
        return usuario;
    }

    public void setUsuario(Usuario usuario) {
        this.usuario = usuario;
    }

    public Endereco getEndereco() {
        return endereco;
    }

    public void setEndereco(Endereco endereco) {
        this.endereco = endereco;
    }

    public boolean isCadastradoManualmente() {
        return cadastradoManualmente;
    }

    public void setCadastradoManualmente(boolean cadastradoManualmente) {
        this.cadastradoManualmente = cadastradoManualmente;
    }

}
