package com.app.cantinho_banho.controller;

import com.app.cantinho_banho.dao.PacoteDAO;
import com.app.cantinho_banho.model.Pacote;
import com.app.cantinho_banho.model.PacoteServico;
import java.io.IOException;
import java.util.List;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;

@WebServlet("/api/pacotes/listar")
public class ListarPacotesServlet extends HttpServlet {

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response) throws IOException {
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");

        try {
            PacoteDAO dao = new PacoteDAO();
            List<Pacote> pacotes = dao.listarTodos();

            StringBuilder json = new StringBuilder();
            json.append("[");

            for (int i = 0; i < pacotes.size(); i++) {
                Pacote p = pacotes.get(i);

                String nomeSeguro = com.app.cantinho_banho.resources.Function.escapeJson(p.getNome());

                StringBuilder itensJson = new StringBuilder("[");
                List<PacoteServico> itens = p.getItens();
                for (int j = 0; j < itens.size(); j++) {
                    PacoteServico item = itens.get(j);
                    String nomeServico = item.getServico() != null
                            ? com.app.cantinho_banho.resources.Function.escapeJson(item.getServico().getNome()) : "";
                    Long servicoId = item.getServico() != null ? item.getServico().getId() : null;

                    itensJson.append("{")
                            .append("\"servicoId\":").append(servicoId).append(",")
                            .append("\"nomeServico\":\"").append(nomeServico).append("\",")
                            .append("\"sessoes\":").append(item.getQuantidadeSessoes())
                            .append("}");

                    if (j < itens.size() - 1) {
                        itensJson.append(",");
                    }
                }
                itensJson.append("]");

                json.append("{")
                        .append("\"id\":").append(p.getId()).append(",")
                        .append("\"nome\":\"").append(nomeSeguro).append("\",")
                        .append("\"itens\":").append(itensJson).append(",")
                        .append("\"sessoes\":").append(p.getQuantidadeSessoesTotal()).append(",")
                        .append("\"validade\":").append(p.getValidadeDias()).append(",")
                        .append("\"valor\":").append(p.getValor())
                        .append("}");

                if (i < pacotes.size() - 1) {
                    json.append(",");
                }
            }
            json.append("]");

            response.setStatus(HttpServletResponse.SC_OK);
            response.getWriter().write(json.toString());

        } catch (Exception e) {
            e.printStackTrace();
            response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            response.getWriter().write("[]");
        }
    }
}
