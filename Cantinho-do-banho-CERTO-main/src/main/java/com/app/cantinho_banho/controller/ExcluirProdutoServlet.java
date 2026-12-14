package com.app.cantinho_banho.controller;

import com.app.cantinho_banho.dao.ProdutoDAO;

import javax.servlet.ServletException;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import java.io.IOException;

@WebServlet("/api/produto/excluir")
public class ExcluirProdutoServlet extends HttpServlet {

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) throws ServletException, IOException {
        request.setCharacterEncoding("UTF-8");
        
        try {
            String idStr = request.getParameter("id");
            if (idStr == null || idStr.trim().isEmpty()) {
                response.sendError(HttpServletResponse.SC_BAD_REQUEST, "ID do produto não fornecido.");
                return;
            }
            
            Long idProduto = Long.parseLong(idStr);

            ProdutoDAO produtoDAO = new ProdutoDAO();
            produtoDAO.excluir(idProduto);

            response.setStatus(HttpServletResponse.SC_OK);
            response.getWriter().write("Produto excluído com sucesso.");

            com.app.cantinho_banho.websocket.AtualizacaoWebSocket.notificarTodosProduto();

        } catch (NumberFormatException e) {
            response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            response.getWriter().write("Formato de ID inválido.");
        } catch (Exception e) {
            response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            response.getWriter().write("Erro ao excluir o produto: " + e.getMessage());
            e.printStackTrace();
        }
    }
}