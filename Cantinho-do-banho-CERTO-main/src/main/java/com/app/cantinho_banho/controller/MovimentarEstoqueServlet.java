package com.app.cantinho_banho.controller;

import com.app.cantinho_banho.dao.EstoqueDAO;
import com.app.cantinho_banho.model.Estoque;

import javax.servlet.ServletException;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import java.io.BufferedReader;
import java.io.IOException;
import java.time.LocalDateTime;

@WebServlet("/api/estoque/movimentar")
public class MovimentarEstoqueServlet extends HttpServlet {

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) throws ServletException, IOException {
        
        request.setCharacterEncoding("UTF-8");
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");

        try {
            String produtoIdStr = null;
            String tipoStr = null;
            String qtdStr = null;

            String contentType = request.getContentType();
            if (contentType != null && contentType.toLowerCase().contains("application/json")) {
                StringBuilder sb = new StringBuilder();
                BufferedReader reader = request.getReader();
                String line;
                while ((line = reader.readLine()) != null) {
                    sb.append(line);
                }
                String jsonPayload = sb.toString();

                produtoIdStr = extrairValorJSON(jsonPayload, "\"produtoId\":");
                tipoStr = extrairValorJSON(jsonPayload, "\"tipoMovimento\":");
                if (tipoStr == null) {
                    tipoStr = extrairValorJSON(jsonPayload, "\"tipo\":");
                }
                qtdStr = extrairValorJSON(jsonPayload, "\"quantidade\":");
            } else {
                produtoIdStr = request.getParameter("produtoId");
                tipoStr = request.getParameter("tipo");
                if (tipoStr == null) {
                    tipoStr = request.getParameter("tipoMovimento");
                }
                qtdStr = request.getParameter("quantidade");
            }

            if (produtoIdStr == null || tipoStr == null || qtdStr == null) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.getWriter().write("{\"erro\": \"Parâmetros obrigatórios ausentes.\"}");
                return;
            }

            Long produtoId = Long.parseLong(produtoIdStr.trim());
            String tipo = tipoStr.trim();
            Integer quantidade = Integer.parseInt(qtdStr.trim());

            if (quantidade <= 0) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.getWriter().write("{\"erro\": \"Quantidade deve ser maior que zero.\"}");
                return;
            }

            EstoqueDAO estoqueDAO = new EstoqueDAO();
            Estoque estoque = estoqueDAO.buscarPorProdutoId(produtoId);

            if (estoque == null) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.getWriter().write("{\"erro\": \"Estoque não encontrado para este produto.\"}");
                return;
            }

            if ("SAIDA".equalsIgnoreCase(tipo)) {
                if (estoque.getQuantidadeAtual() < quantidade) {
                    response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                    response.getWriter().write("{\"erro\": \"Estoque insuficiente! Existem apenas " + estoque.getQuantidadeAtual() + " unidades.\"}");
                    return;
                }
                estoque.setQuantidadeAtual(estoque.getQuantidadeAtual() - quantidade);
                
            } else if ("ENTRADA".equalsIgnoreCase(tipo)) {
                estoque.setQuantidadeAtual(estoque.getQuantidadeAtual() + quantidade);
                estoque.setDataUltimaReposicao(LocalDateTime.now());
                
            } else {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.getWriter().write("{\"erro\": \"Tipo de movimentação inválida.\"}");
                return;
            }

            estoqueDAO.salvar(estoque); 
            
            response.setStatus(HttpServletResponse.SC_OK);
            response.getWriter().write("{\"status\": \"sucesso\"}");
            
            try {
                com.app.cantinho_banho.websocket.AtualizacaoWebSocket.notificarTodosProduto();
            } catch (Exception ignored) { }

        } catch (Exception e) {
            e.printStackTrace();
            response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            response.getWriter().write("{\"erro\": \"Erro interno: " + e.getMessage() + "\"}");
        }
    }

    private String extrairValorJSON(String json, String chave) {
        int inicioChave = json.indexOf(chave);
        if (inicioChave == -1) {
            return null;
        }

        int inicioValor = inicioChave + chave.length();
        int fimValor = json.indexOf(",", inicioValor);

        if (fimValor == -1) {
            fimValor = json.indexOf("}", inicioValor);
        }
        if (fimValor == -1) {
            return null;
        }

        String valor = json.substring(inicioValor, fimValor).trim();
        valor = valor.replace("\"", "").replace("{", "").replace("}", "").trim();

        if (valor.equalsIgnoreCase("null")) {
            return null;
        }

        return valor;
    }
}