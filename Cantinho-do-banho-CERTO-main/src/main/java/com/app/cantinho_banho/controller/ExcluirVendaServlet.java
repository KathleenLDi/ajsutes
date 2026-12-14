package com.app.cantinho_banho.controller;

import com.app.cantinho_banho.dao.VendaDAO;
import java.io.IOException;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;

@WebServlet("/api/vendas/excluir")
public class ExcluirVendaServlet extends HttpServlet {

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) throws IOException {
        response.setContentType("application/json;charset=UTF-8");
        response.setCharacterEncoding("UTF-8");

        try {
            Long id = Long.parseLong(request.getParameter("id"));

            new VendaDAO().excluir(id);

            response.setStatus(HttpServletResponse.SC_OK);
            response.getWriter().write("{\"status\":\"Venda excluída com sucesso.\"}");

            com.app.cantinho_banho.websocket.AtualizacaoWebSocket.notificarTodosVenda();

        } catch (NumberFormatException e) {
            response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            response.getWriter().write("{\"erro\":\"ID inválido.\"}");
        } catch (Exception e) {
            e.printStackTrace();
            response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            response.getWriter().write("{\"erro\":\""
                    + (e.getMessage() != null ? e.getMessage().replace("\"", "'") : "Erro desconhecido")
                    + "\"}");
        }
    }
}
