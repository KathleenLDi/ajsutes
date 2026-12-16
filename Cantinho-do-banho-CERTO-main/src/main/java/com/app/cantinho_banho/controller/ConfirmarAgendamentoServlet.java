package com.app.cantinho_banho.controller;

import com.app.cantinho_banho.dao.AgendamentoDAO;
import com.app.cantinho_banho.model.Agendamento;
import java.io.IOException;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;

@WebServlet("/api/agendamentos/confirmar")
public class ConfirmarAgendamentoServlet extends HttpServlet {

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) throws IOException {
        request.setCharacterEncoding("UTF-8");
        response.setCharacterEncoding("UTF-8");
        response.setContentType("application/json;charset=UTF-8");
        try {
            Long id = Long.parseLong(request.getParameter("id"));
            String novaData = request.getParameter("data");
            String novaHora = request.getParameter("hora");
            String novoStatus = request.getParameter("status");

            AgendamentoDAO dao = new AgendamentoDAO();

            Agendamento agendamento = dao.buscarPorId(id);

            if (agendamento != null) {
                agendamento.setStatus(novoStatus);

                if (novaData != null && !novaData.isEmpty()) {
                    agendamento.setData(LocalDate.parse(novaData));
                }
                if (novaHora != null && !novaHora.isEmpty()) {
                    agendamento.setHora(LocalTime.parse(novaHora));
                }

                if (agendamento.getServico() != null && agendamento.getServico().getValor() != null) {
                    if (agendamento.getValor() == 0.0) {
                        agendamento.setValor(agendamento.getServico().getValor());
                    }
                }

                dao.salvarOuAtualizar(agendamento);

                com.app.cantinho_banho.websocket.AtualizacaoWebSocket.notificarTodos();

                String dataFormatada = agendamento.getData().format(DateTimeFormatter.ofPattern("dd/MM/yyyy"));
                String horaFormatada = agendamento.getHora().format(DateTimeFormatter.ofPattern("HH:mm"));

                String mensagem = String.format(
                        "🐾 *Cantinho do Banho*\n\nOlá, %s! Tudo bem?\n\nSeu agendamento para o(a) *%s* foi confirmado com sucesso:\n📅 Data: %s\n🕒 Horário: %s\n\nEstamos ansiosos para cuidar do seu peludo com todo carinho. Até breve! 🛁✨",
                        agendamento.getDono().getNome(),
                        agendamento.getPet().getNome(),
                        dataFormatada,
                        horaFormatada);

                String telefoneLimpo = agendamento.getDono() != null && agendamento.getDono().getTelefone() != null
                        ? agendamento.getDono().getTelefone().replaceAll("\\D", "")
                        : "";
                if (!telefoneLimpo.isEmpty() && !telefoneLimpo.startsWith("55") && telefoneLimpo.length() <= 11) {
                    telefoneLimpo = "55" + telefoneLimpo;
                }
                String linkWhatsApp = "https://api.whatsapp.com/send?phone=" + telefoneLimpo
                        + "&text=" + java.net.URLEncoder.encode(mensagem, "UTF-8");

                response.getWriter().write("{\"status\":\"success\", \"linkWhatsApp\":\"" + linkWhatsApp + "\"}");
            } else {
                response.setStatus(HttpServletResponse.SC_NOT_FOUND);
                response.getWriter().write("{\"erro\": \"Agendamento não encontrado.\"}");
            }

        } catch (Exception e) {
            response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            response.getWriter().write("{\"erro\": \"Erro ao processar: " + e.getMessage() + "\"}");
        }
    }
}
