package com.app.cantinho_banho.controller;

import com.app.cantinho_banho.dao.ClienteDAO;
import com.app.cantinho_banho.dao.PacoteDAO;
import com.app.cantinho_banho.dao.PetDAO;
import com.app.cantinho_banho.dao.VendaPacoteDAO;
import com.app.cantinho_banho.model.Cliente;
import com.app.cantinho_banho.model.Pacote;
import com.app.cantinho_banho.model.Pet;
import com.app.cantinho_banho.model.VendaPacote;
import java.io.IOException;
import java.time.LocalDateTime;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;

@WebServlet("/api/clientes/vincular-pacote")
public class VincularPacoteServlet extends HttpServlet {

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) throws IOException {
        response.setContentType("application/json");
        request.setCharacterEncoding("UTF-8");
        response.setCharacterEncoding("UTF-8");

        try {
            Long clienteId = Long.parseLong(request.getParameter("clienteId"));
            Long pacoteId = Long.parseLong(request.getParameter("pacoteId"));
            String petIdStr = request.getParameter("petId");
            String formaPagamento = request.getParameter("formaPagamento"); // Novo parâmetro vindo do front

            if (petIdStr == null || petIdStr.trim().isEmpty()) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.getWriter().write("{\"sucesso\": false, \"erro\": \"Selecione para qual pet este pacote é.\"}");
                return;
            }
            Long petId = Long.parseLong(petIdStr);

            ClienteDAO clienteDAO = new ClienteDAO();
            PacoteDAO pacoteDAO = new PacoteDAO();
            PetDAO petDAO = new PetDAO();
            VendaPacoteDAO vendaDAO = new VendaPacoteDAO();

            Cliente cliente = clienteDAO.buscarPorId(clienteId);
            Pacote pacote = pacoteDAO.buscarPorId(pacoteId);
            Pet pet = petDAO.buscarPorId(petId);

            if (cliente != null && pacote != null && pet != null) {
                VendaPacote pacoteExistente = vendaDAO.buscarVendaAtivaPorPacote(pet.getId(), pacote.getId());

                if (pacoteExistente != null) {
                    response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                    String msg = "O pet '" + pet.getNome() + "' já possui o pacote '" + pacote.getNome() + "' ativo com "
                            + pacoteExistente.getSessoesRestantesTotal() + " sessão(ões) restante(s).";

                    response.getWriter().write("{\"sucesso\": false, \"erro\": \"" + com.app.cantinho_banho.resources.Function.escapeJson(msg) + "\"}");
                    return;
                }

                VendaPacote venda = VendaPacote.novaVenda(cliente, pet, pacote, LocalDateTime.now(),
                        pacote.getValor(), formaPagamento);

                vendaDAO.salvar(venda); // Persiste o registro de venda (cascata cria os saldos por serviço)

                response.setStatus(HttpServletResponse.SC_OK);
                response.getWriter().write("{\"sucesso\": true, \"mensagem\": \"Pacote vinculado e venda registrada!\"}");

                com.app.cantinho_banho.websocket.AtualizacaoWebSocket.notificarTodosCadCliente();
            } else {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.getWriter().write("{\"sucesso\": false, \"erro\": \"Cliente, Pet ou Pacote não encontrado.\"}");
            }
        } catch (Exception e) {
            e.printStackTrace();
            response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            response.getWriter().write("{\"sucesso\": false, \"erro\": \"" + com.app.cantinho_banho.resources.Function.escapeJson(e.getMessage()) + "\"}");
        }
    }
}
