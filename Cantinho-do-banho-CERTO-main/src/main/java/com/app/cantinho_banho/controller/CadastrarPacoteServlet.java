package com.app.cantinho_banho.controller;

import com.app.cantinho_banho.dao.PacoteDAO;
import com.app.cantinho_banho.dao.ServicoDAO;
import com.app.cantinho_banho.model.Pacote;
import com.app.cantinho_banho.model.PacoteServico;
import com.app.cantinho_banho.model.Servico;
import com.app.cantinho_banho.resources.Function;
import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonParser;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.logging.Level;
import java.util.logging.Logger;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;

@WebServlet("/api/pacotes/cadastrar")
public class CadastrarPacoteServlet extends HttpServlet {

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) throws IOException {
        request.setCharacterEncoding("UTF-8");

        try {
            String nome = request.getParameter("nome");
            if (nome == null || nome.trim().isEmpty()) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.setContentType("text/plain;charset=UTF-8");
                response.getWriter().write("O Nome do pacote é obrigatório.");
                return;
            }
            if (Function.isInicioBarraInvertida(nome)) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.setContentType("text/plain;charset=UTF-8");
                response.getWriter().write("O Nome não pode iniciar com barra invertida.");
                return;
            }

            int validade = Integer.parseInt(request.getParameter("validade"));
            double valor = Function.parseDecimal(request.getParameter("valor"));
            String itensJson = request.getParameter("itens");

            List<PacoteServico> itens = montarItens(itensJson);
            if (itens.isEmpty()) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.setContentType("text/plain;charset=UTF-8");
                response.getWriter().write("Adicione pelo menos um serviço com a quantidade de sessões.");
                return;
            }

            Pacote pacote = new Pacote();
            pacote.setNome(nome);
            pacote.setValidadeDias(validade);
            pacote.setValor(valor);

            for (PacoteServico item : itens) {
                item.setPacote(pacote);
            }
            pacote.setItens(itens);

            PacoteDAO dao = new PacoteDAO();
            dao.salvar(pacote);

            response.setStatus(HttpServletResponse.SC_OK);
            response.getWriter().write("{\"sucesso\": true}");

            com.app.cantinho_banho.websocket.AtualizacaoWebSocket.notificarTodosPacote();
        } catch (NumberFormatException e) {
            response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            response.setContentType("text/plain;charset=UTF-8");
            response.getWriter().write("Validade ou valor inválido para o pacote.");
        } catch (IOException e) {
            e.printStackTrace();
            response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            response.getWriter().write("Erro ao salvar pacote.");
        } catch (Exception ex) {
            Logger.getLogger(CadastrarPacoteServlet.class.getName()).log(Level.SEVERE, null, ex);
            response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
        }
    }

    /**
     * Converte o JSON [{"servicoId":1,"sessoes":4}, ...] em uma lista de PacoteServico,
     * já com o Servico completo carregado do banco.
     */
    static List<PacoteServico> montarItens(String itensJson) throws Exception {
        List<PacoteServico> itens = new ArrayList<>();
        if (itensJson == null || itensJson.trim().isEmpty()) {
            return itens;
        }

        ServicoDAO servicoDAO = new ServicoDAO();
        JsonArray array = JsonParser.parseString(itensJson).getAsJsonArray();

        for (JsonElement el : array) {
            com.google.gson.JsonObject obj = el.getAsJsonObject();
            Long servicoId = obj.get("servicoId").getAsLong();
            int sessoes = obj.get("sessoes").getAsInt();

            if (sessoes <= 0) {
                continue;
            }

            Servico servico = servicoDAO.buscarPorId(servicoId);
            if (servico == null) {
                throw new Exception("Um dos serviços selecionados não existe no banco de dados.");
            }

            PacoteServico item = new PacoteServico();
            item.setServico(servico);
            item.setQuantidadeSessoes(sessoes);
            itens.add(item);
        }

        return itens;
    }
}
