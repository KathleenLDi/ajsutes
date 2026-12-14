package com.app.cantinho_banho.controller;

import com.app.cantinho_banho.dao.VendaDAO;
import com.app.cantinho_banho.dao.ClienteDAO;
import com.app.cantinho_banho.model.Cliente;
import com.app.cantinho_banho.model.Produto;
import com.app.cantinho_banho.model.Venda;
import com.app.cantinho_banho.resources.Function;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;

import java.io.BufferedReader;
import java.io.IOException;
import java.time.LocalDateTime;
import javax.servlet.ServletException;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;

@WebServlet("/api/vendas")
public class CadastrarVendaServlet extends HttpServlet {

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) throws ServletException, IOException {
        request.setCharacterEncoding("UTF-8");
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");

        try {
            StringBuilder sb = new StringBuilder();
            BufferedReader reader = request.getReader();
            String line;
            while ((line = reader.readLine()) != null) {
                sb.append(line);
            }

            JsonObject json = JsonParser.parseString(sb.toString()).getAsJsonObject();

            String descricao = campoTexto(json, "descricao");
            if (Function.isInicioBarraInvertida(descricao)) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.getWriter().write("{\"erro\":\"A descrição não pode iniciar com barra invertida.\"}");
                return;
            }

            Venda novaVenda = new Venda();

            if (json.has("produto") && json.get("produto").isJsonObject()) {
                JsonObject produtoJson = json.getAsJsonObject("produto");
                if (produtoJson.has("id") && !produtoJson.get("id").isJsonNull()) {
                    Produto produto = new Produto();
                    produto.setId(produtoJson.get("id").getAsLong());
                    novaVenda.setProduto(produto);
                }
            }

            String tipo = campoTexto(json, "tipo");
            novaVenda.setDescricao(descricao);
            novaVenda.setTipo(tipo != null && !tipo.isEmpty() ? tipo : "PRODUTO");
            novaVenda.setQuantidade(json.has("quantidade") && !json.get("quantidade").isJsonNull() ? json.get("quantidade").getAsInt() : 1);
            novaVenda.setValorTotal(json.has("valorTotal") && !json.get("valorTotal").isJsonNull() ? json.get("valorTotal").getAsDouble() : 0.0);
            novaVenda.setClienteNome(campoTexto(json, "clienteNome"));
            if (json.has("clienteId") && !json.get("clienteId").isJsonNull()) {
                Cliente cliente = new ClienteDAO().buscarPorId(json.get("clienteId").getAsLong());
                if (cliente == null) {
                    response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                    response.getWriter().write("{\"erro\":\"Cliente selecionado não foi encontrado.\"}");
                    return;
                }
                novaVenda.setCliente(cliente);
                novaVenda.setClienteNome(cliente.getNome());
            }
            novaVenda.setPetNome(campoTexto(json, "petNome"));
            novaVenda.setFormaPagamento(campoTexto(json, "formaPagamento"));
            novaVenda.setDataVenda(LocalDateTime.now());

            VendaDAO vendaDAO = new VendaDAO();
            vendaDAO.salvar(novaVenda);

            response.setStatus(HttpServletResponse.SC_CREATED);

            StringBuilder jsonResponse = new StringBuilder();
            jsonResponse.append("{")
                    .append("\"status\": \"sucesso\", ")
                    .append("\"mensagem\": \"Venda registrada com sucesso!\"")
                    .append("}");

            response.getWriter().write(jsonResponse.toString());

            com.app.cantinho_banho.websocket.AtualizacaoWebSocket.notificarTodosVenda();

        } catch (Exception e) {
            e.printStackTrace();
            response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);

            String detalhe = Function.mensagemDetalhadaDoErro(e);

            StringBuilder erroResponse = new StringBuilder();
            erroResponse.append("{")
                    .append("\"erro\": \"Erro ao processar a venda: ")
                    .append(detalhe.replace("\"", "'").replace("\n", " "))
                    .append("\"")
                    .append("}");

            response.getWriter().write(erroResponse.toString());
        }
    }

    private String campoTexto(JsonObject json, String campo) {
        if (!json.has(campo) || json.get(campo).isJsonNull()) {
            return null;
        }
        return json.get(campo).getAsString();
    }
}
