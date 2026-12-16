package com.app.cantinho_banho.controller;

import com.app.cantinho_banho.dao.VendaDAO;
import com.app.cantinho_banho.resources.Function;
import java.io.IOException;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;

@WebServlet("/api/vendas/atualizar")
public class AtualizarVendaServlet extends HttpServlet {

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) throws IOException {
        request.setCharacterEncoding("UTF-8");
        response.setContentType("application/json;charset=UTF-8");
        response.setCharacterEncoding("UTF-8");

        try {
            Long id = Long.parseLong(request.getParameter("id"));

            String descricao = request.getParameter("descricao");
            if (Function.isInicioBarraInvertida(descricao)) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.getWriter().write("{\"erro\":\"A descrição não pode iniciar com barra invertida.\"}");
                return;
            }
            if (descricao != null) {
                String limpa = descricao.trim().replaceFirst("^(?i)(\\d+x\\s+)+", "").trim();
                if (!limpa.isEmpty()) {
                    descricao = limpa;
                }
            }

            String clienteNome = request.getParameter("clienteNome");
            String formaPagamento = request.getParameter("formaPagamento");
            Double valorTotal = Function.parseDecimal(request.getParameter("valorTotal"));

            new VendaDAO().atualizar(id, descricao, valorTotal, clienteNome, formaPagamento);

            response.setStatus(HttpServletResponse.SC_OK);
            response.getWriter().write("{\"status\":\"Venda atualizada com sucesso.\"}");

            com.app.cantinho_banho.websocket.AtualizacaoWebSocket.notificarTodosVenda();

        } catch (NumberFormatException e) {
            response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            response.getWriter().write("{\"erro\":\"Dados inválidos enviados.\"}");
        } catch (Exception e) {
            e.printStackTrace();
            response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            response.getWriter().write("{\"erro\":\""
                    + (e.getMessage() != null ? e.getMessage().replace("\"", "'") : "Erro desconhecido")
                    + "\"}");
        }
    }
}
