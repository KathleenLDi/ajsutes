package com.app.cantinho_banho.controller;

import com.app.cantinho_banho.dao.AgendamentoDAO;
import com.app.cantinho_banho.dao.ClienteDAO;
import com.app.cantinho_banho.dao.VendaPacoteDAO;
import com.app.cantinho_banho.model.Agendamento;
import com.app.cantinho_banho.model.Cliente;
import com.app.cantinho_banho.model.Pet;
import com.app.cantinho_banho.model.VendaPacote;
import com.app.cantinho_banho.model.VendaPacoteServico;
import com.app.cantinho_banho.model.Endereco; // 🟢 Novo Import
import com.app.cantinho_banho.model.Usuario;
import java.io.IOException;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;

@WebServlet("/api/clientes/listar")
public class ListarClientesServlet extends HttpServlet {

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response) throws IOException {
        try {
            ClienteDAO dao = new ClienteDAO();
            VendaPacoteDAO vendaDao = new VendaPacoteDAO();
            AgendamentoDAO agendamentoDao = new AgendamentoDAO();
            List<Cliente> clientes = dao.listarTodos();

            StringBuilder json = new StringBuilder();
            json.append("[");

            boolean primeiroCliente = true;

            for (Cliente c : clientes) {
                if (!primeiroCliente) {
                    json.append(",");
                }
                primeiroCliente = false;

                boolean temUsuario = (c.getUsuario() != null);

                json.append("{");
                json.append("\"id\":").append(c.getId()).append(",");
                json.append("\"nome\":\"").append(escapeJson(c.getNome())).append("\",");
                json.append("\"telefone\":\"").append(escapeJson(c.getTelefone())).append("\",");
                json.append("\"temUsuario\":").append(temUsuario).append(",");
                json.append("\"cadastradoManualmente\":").append(c.isCadastradoManualmente()).append(",");

                // Contato do cliente (cadastro próprio); se vazio, usa o do login quando existir
                String emailCliente = c.getEmail();
                String cpfCliente = c.getCpf();
                if (temUsuario) {
                    Usuario u = c.getUsuario();
                    if (emailCliente == null || emailCliente.isEmpty()) {
                        emailCliente = u.getEmail();
                    }
                    if (cpfCliente == null || cpfCliente.isEmpty()) {
                        cpfCliente = u.getCpf();
                    }
                }
                json.append("\"email\":\"").append(escapeJson(emailCliente == null ? "" : emailCliente)).append("\",");
                json.append("\"cpf\":\"").append(escapeJson(cpfCliente == null ? "" : cpfCliente)).append("\",");

                // 🟢 INÍCIO DO BLOCO DE ENDEREÇO
                json.append("\"endereco\":");
                if (c.getEndereco() != null) {
                    Endereco end = c.getEndereco();
                    json.append("{");
                    json.append("\"cep\":\"").append(escapeJson(end.getCep())).append("\",");
                    json.append("\"logradouro\":\"").append(escapeJson(end.getLogradouro())).append("\",");
                    json.append("\"numero\":\"").append(escapeJson(end.getNumero())).append("\",");
                    json.append("\"bairro\":\"").append(escapeJson(end.getBairro())).append("\",");
                    json.append("\"cidade\":\"").append(escapeJson(end.getCidade())).append("\",");
                    json.append("\"uf\":\"").append(escapeJson(end.getUf())).append("\",");
                    json.append("\"complemento\":\"").append(escapeJson(end.getComplemento())).append("\"");
                    json.append("}");
                } else {
                    json.append("null");
                }
                json.append(",");

                List<VendaPacote> pacotesAtivos = vendaDao.listarTodosPorCliente(c.getId());
                json.append("\"pacotes\":[");
                for (int j = 0; j < pacotesAtivos.size(); j++) {
                    VendaPacote vp = pacotesAtivos.get(j);
                    LocalDate dataAssinatura = vp.getDataVenda().toLocalDate();
                    LocalDate validade = dataAssinatura.plusDays(vp.getPacote().getValidadeDias());
                    long diasRestantes = ChronoUnit.DAYS.between(LocalDate.now(), validade);
                    Double valorPago = vp.getValorPago() != null ? vp.getValorPago() : vp.getPacote().getValor();

                    List<Agendamento> sessoesRealizadas = agendamentoDao.listarPorVendaPacote(vp.getId());

                    json.append("{");
                    json.append("\"idVenda\":").append(vp.getId()).append(",");
                    json.append("\"petId\":").append(vp.getPet() != null ? vp.getPet().getId() : null).append(",");
                    json.append("\"petNome\":\"").append(vp.getPet() != null ? escapeJson(vp.getPet().getNome()) : "").append("\",");
                    json.append("\"pacoteNome\":\"").append(escapeJson(vp.getPacote().getNome())).append("\",");
                    json.append("\"sessoesRestantes\":").append(vp.getSessoesRestantesTotal()).append(",");
                    json.append("\"sessoesTotais\":").append(vp.getPacote().getQuantidadeSessoesTotal()).append(",");
                    json.append("\"validade\":\"").append(validade).append("\",");
                    json.append("\"dataAssinatura\":\"").append(dataAssinatura).append("\",");
                    json.append("\"diasRestantes\":").append(diasRestantes).append(",");
                    json.append("\"valorPago\":").append(valorPago != null ? valorPago : 0).append(",");

                    // Um bloco por serviço incluído no pacote, cada um com seu próprio saldo de sessões
                    json.append("\"servicos\":[");
                    List<VendaPacoteServico> saldos = vp.getSaldos();
                    for (int s = 0; s < saldos.size(); s++) {
                        VendaPacoteServico saldo = saldos.get(s);
                        Long servicoId = saldo.getServico() != null ? saldo.getServico().getId() : null;
                        String nomeServico = saldo.getServico() != null ? saldo.getServico().getNome() : "";

                        json.append("{");
                        json.append("\"servicoId\":").append(servicoId).append(",");
                        json.append("\"servicoNome\":\"").append(escapeJson(nomeServico)).append("\",");
                        json.append("\"sessoesTotais\":").append(saldo.getSessoesTotais()).append(",");
                        json.append("\"sessoesRestantes\":").append(saldo.getSessoesRestantes()).append(",");

                        json.append("\"sessoesRealizadas\":[");
                        List<Agendamento> doServico = new java.util.ArrayList<>();
                        for (Agendamento a : sessoesRealizadas) {
                            if (a.getServico() != null && a.getServico().getId().equals(servicoId)) {
                                doServico.add(a);
                            }
                        }
                        for (int k = 0; k < doServico.size(); k++) {
                            Agendamento a = doServico.get(k);
                            json.append("{");
                            json.append("\"servico\":\"").append(escapeJson(nomeServico)).append("\",");
                            json.append("\"data\":\"").append(a.getData() != null ? a.getData().toString() : "").append("\",");
                            json.append("\"sessao\":").append(a.getSessaoUtilizada() != null ? a.getSessaoUtilizada() : "null");
                            json.append("}");
                            if (k < doServico.size() - 1) {
                                json.append(",");
                            }
                        }
                        json.append("]");
                        json.append("}");
                        if (s < saldos.size() - 1) {
                            json.append(",");
                        }
                    }
                    json.append("]");

                    json.append("}");
                    if (j < pacotesAtivos.size() - 1) {
                        json.append(",");
                    }
                }
                json.append("],");


                json.append("\"pets\":[");
                if (c.getPets() != null && !c.getPets().isEmpty()) {
                    boolean primeiroPet = true;
                    for (Pet p : c.getPets()) {
                        if (!primeiroPet) {
                            json.append(",");
                        }
                        primeiroPet = false;

                        json.append("{");
                        json.append("\"id\":").append(p.getId()).append(",");
                        json.append("\"nome\":\"").append(escapeJson(p.getNome())).append("\",");
                        json.append("\"tipo\":\"").append(escapeJson(p.getTipo())).append("\",");
                        json.append("\"porte\":\"").append(escapeJson(p.getPorte())).append("\",");
                        json.append("\"raca\":\"").append(escapeJson(p.getRaca())).append("\",");
                        json.append("\"obs\":\"").append(escapeJson(p.getObs())).append("\"");
                        json.append("}");
                    }
                }
                json.append("]");
                json.append("}");
            }
            json.append("]");

            response.setContentType("application/json");
            response.setCharacterEncoding("UTF-8");
            response.getWriter().write(json.toString());

        } catch (Exception e) { // Alterado para Exception para capturar erros de Cast ou NullPointer
            response.setStatus(500);
            response.getWriter().write("Erro no servidor: " + e.getMessage());
            e.printStackTrace();
        }
    }

    private String escapeJson(String texto) {
        if (texto == null) {
            return "";
        }
        return texto.replace("\\", "\\\\").replace("\"", "\\\"").replace("\n", "\\n").replace("\r", "");
    }
}