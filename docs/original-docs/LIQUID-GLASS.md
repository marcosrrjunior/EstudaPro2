# Reforma visual — Liquid Glass discreto

Aplicada à interface existente, preservando conteúdo, navegação, dados e regras de negócio.

- Menu e cabeçalho com superfícies translúcidas, bordas suaves e cantos arredondados.
- Cartões de conteúdo opacos e sombras discretas. Cores funcionais preservadas.
- Barra de ferramentas do PDF clara no tema claro, escura no tema escuro, centralizada e com rolagem horizontal em telas estreitas.
- PDF e camadas de anotação sem desfoque, escala ou transparência adicionais.
- Configurações → Aparência → Reduzir transparências: fundos sólidos e nenhum desfoque. Preferência local separada por usuário, com aviso caso a gravação falhe.
- Preferência do sistema respeitada por CSS quando suportada.
- Desfoque estático de 10px apenas nas três superfícies de navegação. Menu lateral sem desfoque em dispositivos de toque. Nenhum reflexo animado ou biblioteca adicionada.
- Fonte existente preservada; ajustados apenas peso e espaçamento dos títulos.

Verificação visual com componentes reais e dados isolados, sem operações na conta: painel e leitor entre 320 e 1280px, temas claro/escuro, reabertura da barra de páginas e zoom, opção de reduzir transparências e retenção após recarregar. Sem transbordamento horizontal da página nas seis larguras verificadas. O cronômetro da prévia HTTP está indisponível por não haver Web Locks; sua lógica não foi alterada.

Captura: images/liquid-glass-reader.jpg (PDF sintético de teste).
Limite: desempenho, S Pen e aparência no tablet físico ainda precisam de validação.
