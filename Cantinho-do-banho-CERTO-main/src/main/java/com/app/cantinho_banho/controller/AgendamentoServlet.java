package com.app.cantinho_banho.controller;

import com.app.cantinho_banho.dao.AgendamentoDAO;
import com.app.cantinho_banho.dao.ClienteDAO;
import com.app.cantinho_banho.dao.ConfigEmpresaDAO;
import com.app.cantinho_banho.dao.PetDAO;
import com.app.cantinho_banho.dao.ServicoDAO;
import com.app.cantinho_banho.model.Agendamento;
import com.app.cantinho_banho.model.Cliente;
import com.app.cantinho_banho.model.ConfigEmpresa;
import com.app.cantinho_banho.model.Pet;
import com.app.cantinho_banho.model.Servico;
import com.app.cantinho_banho.resources.Function;

import java.io.IOException;
import java.time.LocalDate;
import java.time.LocalTime;
import javax.servlet.ServletException;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;

@WebServlet("/api/agendar")
public class AgendamentoServlet extends HttpServlet {

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) throws ServletException, IOException {
        request.setCharacterEncoding("UTF-8");
        response.setCharacterEncoding("UTF-8");

        String nomeDono = request.getParameter("nomeDono");
        if (Function.isInicioBarraInvertida(nomeDono)) {
            response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            response.setContentType("text/plain;charset=UTF-8");
            response.getWriter().write("O Nome do Dono não pode iniciar com barra invertida.");
            return;
        }

        String telefone = request.getParameter("telefone");
        String nomePet = request.getParameter("nomePet");
        if (Function.isInicioBarraInvertida(nomePet)) {
            response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            response.setContentType("text/plain;charset=UTF-8");
            response.getWriter().write("O Nome do Pet não pode iniciar com barra invertida.");
            return;
        }

        String racaPet = request.getParameter("racaPet");
        if (Function.isInicioBarraInvertida(racaPet)) {
            response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            response.setContentType("text/plain;charset=UTF-8");
            response.getWriter().write("A Raça do Pet não pode iniciar com barra invertida.");
            return;
        }

        String portePet = request.getParameter("portePet");
        String tipoPet = request.getParameter("tipo");
        String servicoParam = request.getParameter("servico");
        String dataStr = request.getParameter("data");
        String horaStr = request.getParameter("hora");

        ClienteDAO clienteDAO = new ClienteDAO();
        AgendamentoDAO agendamentoDAO = new AgendamentoDAO();

        try {
            if (nomeDono == null || nomeDono.trim().isEmpty()) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.setContentType("application/json;charset=UTF-8");
                response.getWriter().write("{\"erro\":\"Nome do dono é obrigatório.\"}");
                return;
            }
            if (telefone == null || telefone.trim().isEmpty()) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.setContentType("application/json;charset=UTF-8");
                response.getWriter().write("{\"erro\":\"Telefone é obrigatório.\"}");
                return;
            }
            if (nomePet == null || nomePet.trim().isEmpty()) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.setContentType("application/json;charset=UTF-8");
                response.getWriter().write("{\"erro\":\"Nome do pet é obrigatório.\"}");
                return;
            }
            if (servicoParam == null || servicoParam.trim().isEmpty()) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.setContentType("application/json;charset=UTF-8");
                response.getWriter().write("{\"erro\":\"Serviço é obrigatório.\"}");
                return;
            }
            if (dataStr == null || dataStr.trim().isEmpty() || horaStr == null || horaStr.trim().isEmpty()) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.setContentType("application/json;charset=UTF-8");
                response.getWriter().write("{\"erro\":\"Data e horário são obrigatórios.\"}");
                return;
            }
            nomeDono = nomeDono.trim();
            telefone = telefone.trim();
            nomePet = nomePet.trim();
            if (racaPet != null) {
                racaPet = racaPet.trim();
            }

            Long servicoId = Long.parseLong(servicoParam.trim());
            ServicoDAO servicoDAO = new ServicoDAO();
            Servico servicoObj = servicoDAO.buscarPorId(servicoId);
            if (servicoObj == null) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.setContentType("application/json;charset=UTF-8");
                response.getWriter().write("{\"erro\":\"Serviço selecionado não encontrado.\"}");
                return;
            }

            LocalDate data = LocalDate.parse(dataStr.trim());
            LocalTime hora = LocalTime.parse(horaStr.trim());

            // =================================================================
            // NOVA LÓGICA DE AGENDAMENTO FLEXÍVEL (LIMITE POR HORÁRIO)
            // =================================================================
            ConfigEmpresaDAO configDAO = new ConfigEmpresaDAO();
            ConfigEmpresa config = configDAO.obterConfiguracao();

            // Assume 1 como limite padrão caso a configuração não exista no banco ainda
            int limitePorHorario = (config != null && config.getLimitePorHorario() != null && config.getLimitePorHorario() > 0)
                    ? config.getLimitePorHorario() : 1;
            
            // Conta os agendamentos ativos para a mesma data e hora
            long agendamentosAtuais = agendamentoDAO.contarAgendamentosPorHorario(data, hora);

            if (agendamentosAtuais >= limitePorHorario) {
                response.setStatus(HttpServletResponse.SC_CONFLICT);
                response.setContentType("application/json;charset=UTF-8");
                response.getWriter().write("{\"erro\":\"Limite de agendamentos atingido para este horário.\"}");
                return;
            }
            // =================================================================

            Cliente cliente = new Cliente();
            cliente.setCadastradoManualmente(false);
            Pet pet = null;

            Long id = clienteDAO.buscarIdPorTelefoneENome(telefone, nomeDono);

            if (id != null) {
                if (clienteDAO.temUsuario(id)) {
                    cliente = clienteDAO.buscarPorId(id);
                    if (cliente.getNome().equals(nomeDono)) {
                        PetDAO petDAO = new PetDAO();
                        pet = petDAO.buscarPorNomeEDono(nomePet, cliente.getId());
                    } else {
                        cliente = new Cliente();
                        cliente.setCadastradoManualmente(false);
                        cliente.setNome(nomeDono);
                        cliente.setTelefone(telefone);
                    }
                } else {
                    cliente.setNome(nomeDono);
                    cliente.setTelefone(telefone);
                }
            } else {
                cliente.setNome(nomeDono);
                cliente.setTelefone(telefone);
            }

            if (pet == null) {
                pet = new Pet();
                pet.setNome(nomePet);
                pet.setTipo(tipoPet);
                pet.setRaca(racaPet);
                pet.setPorte(portePet);
                pet.setDono(cliente);
            } else {
                pet.setTipo(tipoPet);
                pet.setRaca(racaPet);
                pet.setPorte(portePet);
            }

            Agendamento agendamento = new Agendamento();
            agendamento.setPet(pet);
            agendamento.setData(data);
            agendamento.setHora(hora);
            agendamento.setServico(servicoObj);
            agendamento.setStatus("Novo");

            agendamento = agendamentoDAO.salvarOuAtualizar(agendamento);

            com.app.cantinho_banho.websocket.AtualizacaoWebSocket.notificarTodos();

            response.setContentType("application/json;charset=UTF-8");
            response.getWriter().write("{\"status\":\"success\", \"id\":" + agendamento.getId() + ", \"mensagem\":\"Agendamento confirmado para: " + dataStr + " às " + horaStr + "\"}");

        } catch (NumberFormatException | java.time.format.DateTimeParseException e) {
            response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            response.setContentType("application/json;charset=UTF-8");
            response.getWriter().write("{\"erro\":\"Data, horário ou serviço inválido.\"}");
        } catch (Exception e) {
            response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            response.setContentType("application/json;charset=UTF-8");
            response.getWriter().write("{\"erro\":\"" + Function.escapeJson(e.getMessage()) + "\"}");
        }
    }
}