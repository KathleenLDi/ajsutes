package com.app.cantinho_banho.controller;

import com.app.cantinho_banho.dao.ServicoDAO;
import com.app.cantinho_banho.model.Servico;
import com.app.cantinho_banho.resources.Function;
import java.io.IOException;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;

@WebServlet("/api/servicos/cadastrar")
public class CadastrarServicoServlet extends HttpServlet {

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) throws IOException {
        request.setCharacterEncoding("UTF-8");

        try {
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

            Servico s = new Servico();
            s.setNome(nome.trim());
            s.setValor(valor);

            ServicoDAO dao = new ServicoDAO();
            dao.salvar(s);

            response.setStatus(HttpServletResponse.SC_CREATED);

            com.app.cantinho_banho.websocket.AtualizacaoWebSocket.notificarTodosServico();

        } catch (NumberFormatException e) {
            response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            response.setContentType("text/plain;charset=UTF-8");
            response.getWriter().write("Valor numérico inválido para o serviço.");
        }
    }
}
