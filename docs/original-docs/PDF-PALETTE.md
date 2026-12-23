# Paleta e controles do leitor

- A barra de páginas, zoom e rotação começa oculta. O botão “Mostrar páginas e zoom” no cabeçalho alterna sua visibilidade.
- O ícone de paleta substitui “Tinta”: aceita seleção visual e código hexadecimal de seis dígitos.
- Cinco favoritas podem ser substituídas individualmente. A alteração não recolore anotações existentes.
- Favoritas e visibilidade são preferências locais, separadas pelo identificador do usuário. Não sincronizam entre dispositivos.
- Marcações continuam persistidas na conta. A validação aceita os cinco identificadores legados e cores hex normalizadas. Não houve migração de dados ou alteração das permissões.
- Seleção de cores também disponível no editor de anotações.

Validação: suíte automatizada, TypeScript, compilação e testes do Worker com D1/R2 isolados. Verificação de interação no navegador com componentes reais em ambiente isolado: editar favorita, aplicar cor, reabrir controles e recarregar preferências. Nenhum dado real foi criado pela verificação. S Pen e dispositivo físico não testados nesta etapa.
