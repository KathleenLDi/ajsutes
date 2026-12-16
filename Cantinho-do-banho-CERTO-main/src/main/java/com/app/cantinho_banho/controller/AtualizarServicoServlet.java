package com.app.cantinho_banho.controller;

import com.app.cantinho_banho.dao.ServicoDAO;
import com.app.cantinho_banho.model.Servico;
import com.app.cantinho_banho.resources.Function;
import java.io.IOException;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;

@WebServlet("/api/servicos/atualizar")
public class AtualizarServicoServlet extends HttpServlet {

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) throws IOException {
        request.setCharacterEncoding("UTF-8");
        response.setCharacterEncoding("UTF-8");
        try {
            Long id = Long.parseLong(request.getParameter("id"));
            String nome = request.getParameter("nome");
            if (Function.isInicioBarraInvertida(nome)) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.setContentType("text/plain;charset=UTF-8");
                response.getWriter().write("O Nome não pode iniciar com barra invertida.");
                return;
            }
            
            String valorStr = request.getParameter("valor");
            if (nome == null || nome.trim().isEmpty() || valorStr == null || valorStr.trim().isEmpty()) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.setContentType("text/plain;charset=UTF-8");
                response.getWriter().write("Nome e valor do serviço são obrigatórios.");
                return;
            }

            double valor = Function.parseDecimal(valorStr);
            if (valor < 0) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.setContentType("text/plain;charset=UTF-8");
                response.getWriter().write("O valor do serviço não pode ser negativo.");
                return;
            }

            ServicoDAO dao = new ServicoDAO();
            Servico s = dao.buscarPorId(id);

            if (s != null) {
                s.setNome(nome.trim());
                s.setValor(valor);
                dao.atualizar(s);
                response.setStatus(HttpServletResponse.SC_OK);

                com.app.cantinho_banho.websocket.AtualizacaoWebSocket.notificarTodosServico();
            } else {
                response.setStatus(HttpServletResponse.SC_NOT_FOUND);
            }
        } catch (NumberFormatException e) {
            response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            response.setContentType("text/plain;charset=UTF-8");
            response.getWriter().write("Valor numérico inválido.");
        } catch (Exception e) {
            e.printStackTrace();
            response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
        }
    }
}
