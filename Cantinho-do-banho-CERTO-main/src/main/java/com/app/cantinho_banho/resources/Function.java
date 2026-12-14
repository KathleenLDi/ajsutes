package com.app.cantinho_banho.resources;

public class Function {

    /**
     * Verifica se a string inicia com um caractere que não é uma letra.
     *
     * @param texto
     * @return true se o primeiro caractere for número, símbolo ou espaço.
     */
    public static boolean validarInicioNaoLetra(String texto) {
        if (texto == null || texto.trim().isEmpty()) {
            return false;
        }

        char primeiroChar = texto.trim().charAt(0);

        return !Character.isLetter(primeiroChar);
    }

    public static boolean isInicioBarraInvertida(String texto) {
        if (texto == null) {
            return false;
        }

        // O trim() remove espaços em branco antes de checar a barra
        String limpo = texto.trim();

        return !limpo.isEmpty() && limpo.startsWith("\\");
    }

    /**
     * Extrai a mensagem mais útil de uma exceção para mostrar ao usuário/logar.
     *
     * Exceções de banco do Hibernate (ex: ConstraintViolationException) costumam ter uma
     * mensagem genérica ("could not execute statement") na camada de fora — o motivo real
     * (nome da coluna/tabela/constraint que travou) fica dentro do SQLException do driver
     * do MySQL, acessível via getSQLException(), não pelo getCause() comum.
     */
    public static String mensagemDetalhadaDoErro(Throwable e) {
        Throwable atual = e;

        for (int i = 0; i < 10 && atual != null; i++) {
            if (atual instanceof org.hibernate.exception.ConstraintViolationException) {
                org.hibernate.exception.ConstraintViolationException cve
                        = (org.hibernate.exception.ConstraintViolationException) atual;

                java.sql.SQLException sqlEx = cve.getSQLException();
                if (sqlEx != null && sqlEx.getMessage() != null) {
                    return sqlEx.getMessage();
                }
            }
            atual = (atual.getCause() != null && atual.getCause() != atual) ? atual.getCause() : null;
        }

        return e.getMessage() != null ? e.getMessage() : "Erro desconhecido";
    }
}
