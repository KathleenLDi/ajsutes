package com.app.cantinho_banho.controller;

import com.app.cantinho_banho.dao.ClienteDAO;
import com.app.cantinho_banho.resources.Function;
import java.io.IOException;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;

@WebServlet("/api/clientes/excluir")
public class ExcluirClienteServlet extends HttpServlet {

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) throws IOException {
        request.setCharacterEncoding("UTF-8");
        response.setContentType("application/json;charset=UTF-8");
        response.setCharacterEncoding("UTF-8");

        try {
            Long id = Long.parseLong(request.getParameter("id"));

            new ClienteDAO().remover(id);

            response.setStatus(HttpServletResponse.SC_OK);
            response.getWriter().write("{\"status\":\"Cliente excluído com sucesso.\"}");

            com.app.cantinho_banho.websocket.AtualizacaoWebSocket.notificarTodosCadCliente();

        } catch (NumberFormatException e) {
            response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            response.getWriter().write("{\"erro\":\"ID inválido.\"}");
        } catch (Exception e) {
            e.printStackTrace();
            response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);

            String detalhe = Function.mensagemDetalhadaDoErro(e);
            response.getWriter().write("{\"erro\":\"Erro interno: "
                    + detalhe.replace("\"", "'").replace("\n", " ")
                    + "\"}");
        }
    }
}
