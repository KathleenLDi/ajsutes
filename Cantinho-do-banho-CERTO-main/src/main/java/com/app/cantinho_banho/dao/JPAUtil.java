package com.app.cantinho_banho.dao;

import java.util.HashMap;
import java.util.Map;
import javax.persistence.EntityManager;
import javax.persistence.EntityManagerFactory;
import javax.persistence.Persistence;

public class JPAUtil {

    private static volatile EntityManagerFactory factory;
    private static volatile String customUrl;
    private static volatile String customUser;
    private static volatile String customPass;

    public static void configure(String url, String user, String pass) {
        synchronized (JPAUtil.class) {
            close();
            customUrl = url;
            customUser = user;
            customPass = pass;
        }
    }

    private static EntityManagerFactory getFactory() {
        if (factory == null || !factory.isOpen()) {
            synchronized (JPAUtil.class) {
                if (factory == null || !factory.isOpen()) {
                    Map<String, Object> overrides = new HashMap<>();

                    String dbUrl = customUrl != null ? customUrl : lerConfig("db.url", "DB_URL");
                    if (dbUrl != null && !dbUrl.trim().isEmpty()) {
                        overrides.put("javax.persistence.jdbc.url", dbUrl.trim());
                    }

                    String dbUser = customUser != null ? customUser : lerConfig("db.user", "DB_USER");
                    if (dbUser != null && !dbUser.trim().isEmpty()) {
                        overrides.put("javax.persistence.jdbc.user", dbUser.trim());
                    }

                    String dbPass = customPass != null ? customPass : lerConfig("db.pass", "DB_PASS");
                    if (dbPass != null) {
                        overrides.put("javax.persistence.jdbc.password", dbPass);
                    }

                    factory = Persistence.createEntityManagerFactory("CantinhoBanhoPU", overrides);
                }
            }
        }
        return factory;
    }

    private static String lerConfig(String propKey, String envKey) {
        String val = System.getProperty(propKey);
        if (val != null) {
            return val;
        }
        return System.getenv(envKey);
    }

    public static EntityManager getEntityManager() {
        return getFactory().createEntityManager();
    }

    public static void close() {
        synchronized (JPAUtil.class) {
            if (factory != null && factory.isOpen()) {
                factory.close();
            }
            factory = null;
        }
    }
}
