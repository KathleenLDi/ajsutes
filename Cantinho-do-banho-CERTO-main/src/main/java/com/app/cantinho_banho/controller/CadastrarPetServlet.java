/*
 * Click nbfs://nbhost/SystemFileSystem/Templates/Licenses/license-default.txt to change this license
 * Click nbfs://nbhost/SystemFileSystem/Templates/Classes/Class.java to edit this template
 */
package com.app.cantinho_banho.controller;

import com.app.cantinho_banho.dao.ClienteDAO;
import com.app.cantinho_banho.dao.PetDAO;
import com.app.cantinho_banho.model.Cliente;
import com.app.cantinho_banho.model.Pet;
import com.app.cantinho_banho.resources.Function;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import java.io.IOException;
import java.util.stream.Collectors;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;

@WebServlet("/api/pets/salvar")
public class CadastrarPetServlet extends HttpServlet {

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) throws IOException {
        request.setCharacterEncoding("UTF-8");
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");

        try {
            String jsonStr = request.getReader().lines().collect(Collectors.joining());
            JsonObject obj = JsonParser.parseString(jsonStr).getAsJsonObject();

            Pet pet = new Pet();

            String idStr = getJsonString(obj, "id");
            if (idStr != null && !idStr.isEmpty() && !"null".equalsIgnoreCase(idStr)) {
                pet.setId(Long.parseLong(idStr));
            }

            pet.setNome(getJsonString(obj, "nome"));
            if (Function.isInicioBarraInvertida(pet.getNome())) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.setContentType("text/plain;charset=UTF-8");
                response.getWriter().write("O Nome não pode iniciar com barra invertida.");
                return;
            }
            pet.setTipo(getJsonString(obj, "tipo"));
            if (Function.isInicioBarraInvertida(pet.getTipo())) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.setContentType("text/plain;charset=UTF-8");
                response.getWriter().write("O Tipo não pode iniciar com barra invertida.");
                return;
            }

            pet.setRaca(getJsonString(obj, "raca"));
            if (Function.isInicioBarraInvertida(pet.getRaca())) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.setContentType("text/plain;charset=UTF-8");
                response.getWriter().write("A Raça não pode iniciar com barra invertida.");
                return;
            }

            pet.setPorte(getJsonString(obj, "porte"));
            pet.setObs(getJsonString(obj, "obs"));
            if (Function.isInicioBarraInvertida(pet.getObs())) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.setContentType("text/plain;charset=UTF-8");
                response.getWriter().write("A Observação não pode iniciar com barra invertida.");
                return;
            }

            String clienteIdStr = getJsonString(obj, "clienteId");
            if (clienteIdStr == null || clienteIdStr.isEmpty()) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.getWriter().write("{\"erro\": \"Cliente é obrigatório.\"}");
                return;
            }

            Long clienteId = Long.parseLong(clienteIdStr);
            Cliente cliente = new ClienteDAO().buscarPorId(clienteId);
            if (cliente == null) {
                response.setStatus(HttpServletResponse.SC_NOT_FOUND);
                response.getWriter().write("{\"erro\": \"Cliente não encontrado.\"}");
                return;
            }
            pet.setDono(cliente);

            Pet salvo = new PetDAO().salvarOuAtualizar(pet);
            if (salvo == null) {
                response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
                response.getWriter().write("{\"erro\": \"Falha ao salvar o pet no banco de dados.\"}");
                return;
            }
            response.getWriter().write("{\"status\": \"sucesso\"}");

            com.app.cantinho_banho.websocket.AtualizacaoWebSocket.notificarTodosCadPet();

        } catch (Exception e) {
            response.setStatus(500);
            response.getWriter().write("{\"erro\": \"Erro ao salvar pet.\"}");
        }
    }

    private String getJsonString(JsonObject obj, String campo) {
        if (obj == null || !obj.has(campo)) {
            return "";
        }
        JsonElement el = obj.get(campo);
        if (el == null || el.isJsonNull()) {
            return "";
        }
        return el.getAsString();
    }
}
