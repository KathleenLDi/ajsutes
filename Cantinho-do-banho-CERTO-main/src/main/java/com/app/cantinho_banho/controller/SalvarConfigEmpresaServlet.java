package com.app.cantinho_banho.controller;

import com.app.cantinho_banho.dao.ConfigEmpresaDAO;
import com.app.cantinho_banho.model.ConfigEmpresa;
import com.app.cantinho_banho.resources.Function;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import javax.servlet.ServletException;
import javax.servlet.annotation.MultipartConfig;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import javax.servlet.http.Part;

@WebServlet("/api/config/empresa/salvar")
@MultipartConfig
public class SalvarConfigEmpresaServlet extends HttpServlet {

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) throws IOException, ServletException {
        try {
            request.setCharacterEncoding("UTF-8");
            ConfigEmpresaDAO dao = new ConfigEmpresaDAO();

            ConfigEmpresa config = dao.obterConfiguracao();
            if (config == null) {
                config = new ConfigEmpresa();
            }
            config.setRazaoSocial(request.getParameter("razaoSocial"));
            if (Function.isInicioBarraInvertida(config.getRazaoSocial())) {
                enviarRespostaErro(response, "A Razão Social não pode iniciar com barra invertida.");
                return;
            }

            config.setCnpj(request.getParameter("cnpj"));
            if (Function.isInicioBarraInvertida(config.getCnpj())) {
                enviarRespostaErro(response, "O CNPJ não pode iniciar com barra invertida.");
                return;
            }

            config.setInscricaoEstadual(request.getParameter("ie"));

            config.setEmailNotificacao(request.getParameter("emailNotificacao"));
            config.setWhatsappContato(request.getParameter("whatsappContato"));

            String regimeStr = request.getParameter("regimeTributario");
            if (regimeStr != null && !regimeStr.trim().isEmpty()) {
                config.setRegimeTributario(Integer.parseInt(regimeStr.trim()));
            }

            String ambienteStr = request.getParameter("ambiente");
            if (ambienteStr != null && !ambienteStr.trim().isEmpty()) {
                config.setAmbiente(Integer.parseInt(ambienteStr.trim()));
            }

            String limiteHorarioStr = request.getParameter("limitePorHorario");
            config.setLimitePorHorario((limiteHorarioStr != null && !limiteHorarioStr.trim().isEmpty())
                    ? Integer.parseInt(limiteHorarioStr.trim()) : 5);

            config.setCertificadoSenha(request.getParameter("senhaCertificado"));
            Part filePart = request.getPart("certificado");
            if (filePart != null && filePart.getSize() > 0) {
                ByteArrayOutputStream baos = new ByteArrayOutputStream();
                byte[] buffer = new byte[4096];
                try (InputStream is = filePart.getInputStream()) {
                    int n;
                    while ((n = is.read(buffer)) != -1) {
                        baos.write(buffer, 0, n);
                    }
                }
                config.setCertificadoPfx(baos.toByteArray());
            }

            dao.salvar(config);
            com.app.cantinho_banho.websocket.AtualizacaoWebSocket.notificarTodosConfigEmpresa();

            response.setStatus(HttpServletResponse.SC_OK);

        } catch (Exception e) {
            response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            e.printStackTrace();
        }
    }

    private void enviarRespostaErro(HttpServletResponse response, String mensagem) throws IOException {
        response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
        response.setContentType("text/plain;charset=UTF-8");
        response.getWriter().write(mensagem);
    }
}
