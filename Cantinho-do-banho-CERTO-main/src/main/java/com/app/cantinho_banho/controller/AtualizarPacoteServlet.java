package com.app.cantinho_banho.controller;

import com.app.cantinho_banho.dao.PacoteDAO;
import com.app.cantinho_banho.model.Pacote;
import com.app.cantinho_banho.model.PacoteServico;
import com.app.cantinho_banho.resources.Function;

import javax.servlet.ServletException;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;

@WebServlet("/api/pacotes/atualizar")
public class AtualizarPacoteServlet extends HttpServlet {

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        req.setCharacterEncoding("UTF-8");
        resp.setContentType("application/json; charset=UTF-8");

        try {
            Long id = Long.parseLong(req.getParameter("id"));
            String nome = req.getParameter("nome");
            if (nome == null || nome.trim().isEmpty()) {
                resp.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                resp.setContentType("text/plain;charset=UTF-8");
                resp.getWriter().write("O Nome do pacote é obrigatório.");
                return;
            }
            if (Function.isInicioBarraInvertida(nome)) {
                resp.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                resp.setContentType("text/plain;charset=UTF-8");
                resp.getWriter().write("O Nome não pode iniciar com barra invertida.");
                return;
            }

            int validade = Integer.parseInt(req.getParameter("validade"));
            Double valor = Function.parseDecimal(req.getParameter("valor"));
            String itensJson = req.getParameter("itens");

            List<PacoteServico> itens = CadastrarPacoteServlet.montarItens(itensJson);
            if (itens.isEmpty()) {
                resp.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                resp.setContentType("text/plain;charset=UTF-8");
                resp.getWriter().write("Adicione pelo menos um serviço com a quantidade de sessões.");
                return;
            }

            PacoteDAO pacoteDAO = new PacoteDAO();
            Pacote pacote = pacoteDAO.buscarPorId(id);

            if (pacote == null) {
                resp.setStatus(HttpServletResponse.SC_NOT_FOUND);
                resp.getWriter().write("Pacote não encontrado.");
                return;
            }

            pacote.setNome(nome);
            pacote.setValidadeDias(validade);
            pacote.setValor(valor);

            // Substitui os itens antigos pelos novos (orphanRemoval cuida da limpeza no banco)
            pacote.getItens().clear();
            for (PacoteServico item : itens) {
                item.setPacote(pacote);
                pacote.getItens().add(item);
            }

            pacoteDAO.salvar(pacote);

            resp.setStatus(HttpServletResponse.SC_OK);
            resp.getWriter().write("{\"status\": \"Pacote atualizado com sucesso\"}");

            com.app.cantinho_banho.websocket.AtualizacaoWebSocket.notificarTodosPacote();

        } catch (NumberFormatException e) {
            resp.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            resp.getWriter().write("Erro nos dados enviados. Verifique números e valores vazios.");
        } catch (Exception e) {
            e.printStackTrace();
            resp.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            resp.getWriter().write("Erro interno: " + e.getMessage());
        }
    }
}
