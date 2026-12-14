package com.app.cantinho_banho.controller;

import com.app.cantinho_banho.dao.PetDAO;
import java.io.IOException;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;

@WebServlet("/api/pets/excluir")
public class ExcluirPetServlet extends HttpServlet {

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) throws IOException {
        request.setCharacterEncoding("UTF-8");
        response.setContentType("application/json;charset=UTF-8");
        response.setCharacterEncoding("UTF-8");

        try {
            Long id = Long.parseLong(request.getParameter("id"));

            new PetDAO().remover(id);

            response.setStatus(HttpServletResponse.SC_OK);
            response.getWriter().write("{\"status\":\"Pet excluído com sucesso.\"}");

            com.app.cantinho_banho.websocket.AtualizacaoWebSocket.notificarTodosCadPet();

        } catch (NumberFormatException e) {
            response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            response.getWriter().write("{\"erro\":\"ID inválido.\"}");
        } catch (Exception e) {
            e.printStackTrace();
            response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            response.getWriter().write("{\"erro\":\"Erro interno: " + e.getMessage() + "\"}");
        }
    }
}
