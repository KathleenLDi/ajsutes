package com.app.cantinho_banho.controller;

import com.app.cantinho_banho.dao.FuncionarioDAO;
import com.app.cantinho_banho.model.Endereco;
import com.app.cantinho_banho.model.Funcionario;
import com.app.cantinho_banho.model.Usuario;
import java.io.IOException;
import java.time.format.DateTimeFormatter;
import java.util.List;
import javax.servlet.ServletException;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;

@WebServlet("/api/funcionarios/listar-adm")
public class ListarFuncionariosAdmServlet extends HttpServlet {

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response) throws ServletException, IOException {
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");

        try {
            FuncionarioDAO dao = new FuncionarioDAO();
            List<Funcionario> lista = dao.buscarTodos();

            // Montagem manual de um JSON (Array de objetos)
            StringBuilder json = new StringBuilder("[");
            for (int i = 0; i < lista.size(); i++) {
                Funcionario f = lista.get(i);

                Usuario u = f.getUsuario();

                String nome = (u != null && u.getNome() != null) ? u.getNome() : "";
                String email = (u != null && u.getEmail() != null) ? u.getEmail() : "";
                String cpf = (u != null && u.getCpf() != null) ? u.getCpf() : "";
                String rg = (u != null && u.getRg() != null) ? u.getRg() : "";
                String perfil = (u != null && u.getPerfil() != null) ? u.getPerfil() : "Funcionario";
                String data_criacao = "";
                if (u != null && u.getDataCriacao() != null) {
                    DateTimeFormatter formatador = DateTimeFormatter.ofPattern("dd/MM/yyyy 'às' HH:mm");
                    data_criacao = u.getDataCriacao().format(formatador);
                }
                Boolean conta_ativa = (u != null) ? u.isAtivo() : false;

                Long idFuncionario = (u != null) ? f.getId() : 0L;
                String matricula = f.getMatricula() != null ? f.getMatricula() : "";
                String funcao = f.getFuncao() != null ? f.getFuncao() : "";
                Double salario = f.getSalario() != null ? f.getSalario() : 0.0;

                json.append("{")
                        .append("\"id\":").append(idFuncionario).append(",")
                        .append("\"nome\":\"").append(com.app.cantinho_banho.resources.Function.escapeJson(nome)).append("\",")
                        .append("\"email\":\"").append(com.app.cantinho_banho.resources.Function.escapeJson(email)).append("\",")
                        .append("\"cpf\":\"").append(com.app.cantinho_banho.resources.Function.escapeJson(cpf)).append("\",")
                        .append("\"rg\":\"").append(com.app.cantinho_banho.resources.Function.escapeJson(rg)).append("\",")
                        .append("\"perfil\":\"").append(com.app.cantinho_banho.resources.Function.escapeJson(perfil)).append("\",")
                        .append("\"data_criacao\":\"").append(com.app.cantinho_banho.resources.Function.escapeJson(data_criacao)).append("\",")
                        .append("\"conta_ativa\":\"").append(conta_ativa).append("\",")
                        .append("\"matricula\":\"").append(com.app.cantinho_banho.resources.Function.escapeJson(matricula)).append("\",")
                        .append("\"funcao\":\"").append(com.app.cantinho_banho.resources.Function.escapeJson(funcao)).append("\",")
                        .append("\"salario\":").append(salario).append(",");

                if (f.getEndereco() != null) {
                    Endereco end = f.getEndereco();
                    json.append("\"endereco\":{")
                            .append("\"cep\":\"").append(com.app.cantinho_banho.resources.Function.escapeJson(end.getCep())).append("\",")
                            .append("\"logradouro\":\"").append(com.app.cantinho_banho.resources.Function.escapeJson(end.getLogradouro())).append("\",")
                            .append("\"numero\":\"").append(com.app.cantinho_banho.resources.Function.escapeJson(end.getNumero())).append("\",")
                            .append("\"bairro\":\"").append(com.app.cantinho_banho.resources.Function.escapeJson(end.getBairro())).append("\",")
                            .append("\"cidade\":\"").append(com.app.cantinho_banho.resources.Function.escapeJson(end.getCidade())).append("\",")
                            .append("\"uf\":\"").append(com.app.cantinho_banho.resources.Function.escapeJson(end.getUf())).append("\",")
                            .append("\"complemento\":\"").append(com.app.cantinho_banho.resources.Function.escapeJson(end.getComplemento())).append("\"")
                            .append("}");
                } else {
                    json.append("\"endereco\":null");
                }

                json.append("}");

                if (i < lista.size() - 1) {
                    json.append(",");
                }
            }
            json.append("]");

            System.out.println("Analise:\n" + json.toString());
            response.setStatus(200);
            response.getWriter().write(json.toString());

        } catch (Exception e) {
            response.setStatus(500);
            response.getWriter().write("{\"erro\": \"Erro ao buscar funcionários: " + e.getMessage() + "\"}");
        }
    }
}
