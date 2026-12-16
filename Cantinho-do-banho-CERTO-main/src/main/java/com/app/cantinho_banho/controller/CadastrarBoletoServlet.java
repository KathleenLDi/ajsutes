package com.app.cantinho_banho.controller;

import com.app.cantinho_banho.dao.BoletoDAO;
import com.app.cantinho_banho.model.Boleto;

import java.time.LocalDate;
import java.util.UUID;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import java.io.IOException;

@WebServlet("/api/boletos/cadastrar")
public class CadastrarBoletoServlet extends HttpServlet {

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) throws IOException {
        request.setCharacterEncoding("UTF-8");
        response.setCharacterEncoding("UTF-8");
        response.setContentType("application/json;charset=UTF-8");

        try {
            String descricao = request.getParameter("descricao");
            if (descricao == null || descricao.trim().isEmpty()) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.getWriter().write("{\"erro\": \"A descrição do boleto é obrigatória.\"}");
                return;
            }
            if (com.app.cantinho_banho.resources.Function.isInicioBarraInvertida(descricao)) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.getWriter().write("{\"erro\": \"A descrição não pode iniciar com barra invertida.\"}");
                return;
            }
            descricao = descricao.trim();

            Double valor = com.app.cantinho_banho.resources.Function.parseDecimal(request.getParameter("valor"));
            String dataVencimentoStr = request.getParameter("dataVencimento");
            if (dataVencimentoStr == null || dataVencimentoStr.trim().isEmpty()) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.getWriter().write("{\"erro\": \"A data de vencimento é obrigatória.\"}");
                return;
            }
            String linhaDigitavel = request.getParameter("linhaDigitavel");

            boolean recorrente = "true".equals(request.getParameter("recorrente"));
            int meses = 1;
            if (recorrente) {
                try {
                    meses = Integer.parseInt(request.getParameter("meses"));
                } catch (NumberFormatException ignored) {
                    meses = 12;
                }
                if (meses < 2) {
                    meses = 12;
                }
            }

            BoletoDAO dao = new BoletoDAO();
            LocalDate dataBase = LocalDate.parse(dataVencimentoStr.trim());

            String grupoRecorrencia = (recorrente && meses > 1) ? UUID.randomUUID().toString() : null;

            for (int i = 0; i < meses; i++) {
                Boleto boleto = new Boleto();
                boleto.setDescricao(recorrente && i > 0 ? descricao + " (" + (i + 1) + "/" + meses + ")" : descricao);
                boleto.setValor(valor);
                boleto.setDataVencimento(dataBase.plusMonths(i).toString());
                // A linha digitável muda a cada mês na vida real — só a do 1º mês é conhecida agora.
                boleto.setLinhaDigitavel(i == 0 ? linhaDigitavel : null);
                boleto.setStatus("Pendente");

                if (grupoRecorrencia != null) {
                    boleto.setGrupoRecorrencia(grupoRecorrencia);
                    boleto.setParcela(i + 1);
                    boleto.setTotalParcelas(meses);
                }

                dao.salvar(boleto);
            }

            response.setStatus(HttpServletResponse.SC_OK);
            response.getWriter().write("{\"mensagem\": \""
                    + (recorrente ? meses + " boletos recorrentes cadastrados com sucesso!" : "Boleto cadastrado com sucesso!")
                    + "\"}");
            com.app.cantinho_banho.websocket.AtualizacaoWebSocket.notificarTodosBoletos();
        } catch (NumberFormatException | java.time.format.DateTimeParseException e) {
            response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            response.getWriter().write("{\"erro\": \"Valor ou data de vencimento inválido.\"}");
        } catch (Exception e) {
            e.printStackTrace();
            response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            response.getWriter().write("{\"erro\": \"Erro ao salvar boleto.\"}");
        }
    }
}
