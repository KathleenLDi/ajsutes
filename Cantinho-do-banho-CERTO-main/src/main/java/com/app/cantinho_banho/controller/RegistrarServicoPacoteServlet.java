package com.app.cantinho_banho.controller;

import com.app.cantinho_banho.dao.AgendamentoDAO;
import com.app.cantinho_banho.dao.PetDAO;
import com.app.cantinho_banho.dao.VendaPacoteDAO;
import com.app.cantinho_banho.model.Agendamento;
import com.app.cantinho_banho.model.Pet;
import com.app.cantinho_banho.model.VendaPacote;
import com.app.cantinho_banho.model.VendaPacoteServico;
import java.io.IOException;
import java.time.LocalDate;
import java.time.LocalTime;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;

@WebServlet("/api/pacotes/registrar-servico")
public class RegistrarServicoPacoteServlet extends HttpServlet {

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) throws IOException {
        request.setCharacterEncoding("UTF-8");
        response.setCharacterEncoding("UTF-8");
        response.setContentType("application/json;charset=UTF-8");

        try {
            Long petId = Long.parseLong(request.getParameter("petId"));
            Long vendaPacoteId = Long.parseLong(request.getParameter("pacoteId"));
            Long servicoId = Long.parseLong(request.getParameter("servicoId"));
            String dataServicoStr = request.getParameter("dataServico");

            if (dataServicoStr == null || dataServicoStr.trim().isEmpty()) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.getWriter().write("{\"erro\":\"Informe a data em que o serviço foi realizado.\"}");
                return;
            }

            LocalDate dataServico = LocalDate.parse(dataServicoStr);

            PetDAO petDAO = new PetDAO();
            Pet pet = petDAO.buscarPorId(petId);
            if (pet == null) {
                response.setStatus(HttpServletResponse.SC_NOT_FOUND);
                response.getWriter().write("{\"erro\":\"Pet não encontrado.\"}");
                return;
            }

            VendaPacoteDAO vendaDAO = new VendaPacoteDAO();
            VendaPacote venda = vendaDAO.buscarPorId(vendaPacoteId);
            if (venda == null) {
                response.setStatus(HttpServletResponse.SC_NOT_FOUND);
                response.getWriter().write("{\"erro\":\"Pacote não encontrado.\"}");
                return;
            }

            VendaPacoteServico saldo = venda.getSaldoDoServico(servicoId);
            if (saldo == null) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.getWriter().write("{\"erro\":\"Este pacote não inclui o serviço informado.\"}");
                return;
            }

            if (saldo.getSessoesRestantes() == null || saldo.getSessoesRestantes() <= 0) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.getWriter().write("{\"erro\":\"Este serviço já não possui sessões restantes neste pacote.\"}");
                return;
            }

            int total = saldo.getSessoesTotais();
            int sessaoAtual = total - saldo.getSessoesRestantes() + 1;

            Agendamento agendamento = new Agendamento();
            agendamento.setPet(pet);
            agendamento.setServico(saldo.getServico());
            agendamento.setVendaPacote(venda);
            agendamento.setSessaoUtilizada(sessaoAtual);
            agendamento.setStatus("Concluido");
            agendamento.setStatusPagamento("Pago");
            agendamento.setFormPagamento("Pacote");
            agendamento.setValor(0);
            agendamento.setData(dataServico);
            agendamento.setHora(LocalTime.now().withNano(0));

            AgendamentoDAO agendamentoDAO = new AgendamentoDAO();
            agendamentoDAO.salvarOuAtualizar(agendamento);

            saldo.setSessoesRestantes(saldo.getSessoesRestantes() - 1);
            vendaDAO.atualizarSaldo(saldo);

            com.app.cantinho_banho.websocket.AtualizacaoWebSocket.notificarTodos();
            com.app.cantinho_banho.websocket.AtualizacaoWebSocket.notificarTodosPacote();

            response.setStatus(HttpServletResponse.SC_OK);
            response.getWriter().write("{\"status\":\"Serviço do pacote registrado com sucesso.\"}");

        } catch (NumberFormatException e) {
            response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            response.getWriter().write("{\"erro\":\"Dados inválidos enviados.\"}");
        } catch (Exception e) {
            e.printStackTrace();
            response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            response.getWriter().write("{\"erro\":\"Erro interno: " + e.getMessage() + "\"}");
        }
    }
}
