package com.app.cantinho_banho.controller;

import com.app.cantinho_banho.dao.VendaPacoteDAO;
import com.app.cantinho_banho.model.VendaPacote;
import com.app.cantinho_banho.model.VendaPacoteServico;
import java.io.IOException;
import java.util.List;
import javax.servlet.ServletException;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;

@WebServlet("/api/pacotes/vendas/listar")
public class ListarVendasServlet extends HttpServlet {

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response) 
            throws ServletException, IOException {
        
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");

        try {
            VendaPacoteDAO dao = new VendaPacoteDAO();
            List<VendaPacote> vendas = dao.listarTodas();

            StringBuilder json = new StringBuilder();
            json.append("[");

            for (int i = 0; i < vendas.size(); i++) {
                VendaPacote v = vendas.get(i);
                json.append("{");
                json.append("\"id\":").append(v.getId()).append(",");
                json.append("\"clienteNome\":\"").append(com.app.cantinho_banho.resources.Function.escapeJson(v.getCliente() != null ? v.getCliente().getNome() : "")).append("\",");
                json.append("\"petId\":").append(v.getPet() != null ? v.getPet().getId() : null).append(",");
                json.append("\"petNome\":\"").append(com.app.cantinho_banho.resources.Function.escapeJson(v.getPet() != null ? v.getPet().getNome() : "")).append("\",");
                json.append("\"pacoteNome\":\"").append(com.app.cantinho_banho.resources.Function.escapeJson(v.getPacote() != null ? v.getPacote().getNome() : "")).append("\",");
                json.append("\"valorPago\":").append(v.getValorPago()).append(",");
                json.append("\"formaPagamento\":\"").append(com.app.cantinho_banho.resources.Function.escapeJson(v.getFormaPagamento())).append("\",");
                json.append("\"dataVenda\":\"").append(v.getDataVenda() != null ? v.getDataVenda().toString() : "").append("\",");
                json.append("\"sessoesRestantes\":").append(v.getSessoesRestantesTotal()).append(",");

                json.append("\"servicos\":[");
                List<VendaPacoteServico> saldos = v.getSaldos();
                for (int s = 0; s < saldos.size(); s++) {
                    VendaPacoteServico saldo = saldos.get(s);
                    json.append("{");
                    json.append("\"servicoId\":").append(saldo.getServico() != null ? saldo.getServico().getId() : null).append(",");
                    json.append("\"servicoNome\":\"").append(com.app.cantinho_banho.resources.Function.escapeJson(saldo.getServico() != null ? saldo.getServico().getNome() : "")).append("\",");
                    json.append("\"sessoesTotais\":").append(saldo.getSessoesTotais()).append(",");
                    json.append("\"sessoesRestantes\":").append(saldo.getSessoesRestantes());
                    json.append("}");
                    if (s < saldos.size() - 1) {
                        json.append(",");
                    }
                }
                json.append("]");
                json.append("}");

                if (i < vendas.size() - 1) {
                    json.append(",");
                }
            }

            json.append("]");
            response.getWriter().write(json.toString());

        } catch (Exception e) {
            e.printStackTrace();
            response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            response.getWriter().write("{\"erro\": \"Erro ao processar lista de vendas\"}");
        }
    }
}