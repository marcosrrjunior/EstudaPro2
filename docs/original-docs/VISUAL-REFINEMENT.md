# Refinamento visual — 07/11/2026

Implementação da direção visual aprovada: superfícies sólidas para conteúdo, vidro discreto na navegação, raios e espaçamento consistentes, títulos Sora e texto Inter. Fontes variáveis Latin hospedadas localmente (Fontsource 5.3.0), licenças OFL incluídas em public/fonts.

Visão geral: retomada do PDF em destaque, seguida por próximo bloco e revisões; preservados os indicadores e os modos por horas/metas. Materiais: biblioteca em lista compacta, identificação da disciplina por ponto colorido acompanhado de nome, edição/download/exclusão mantidos. Planejamento: dias separados, identificação de Hoje e formulário adaptado a telas estreitas. Leitor preserva a barra flutuante, busca e painel recolhível publicados anteriormente; nenhuma alteração na geometria de páginas ou anotações.

Arquivos principais: app/layout.tsx; components/estudapro/refinement.css; app.tsx; dashboard.tsx; today-study.tsx; pdf-reader.tsx; study.tsx; public/fonts.

Validação: TypeScript e 75 testes unitários aprovados; build web aprovado. Navegador com componentes reais e dados sintéticos isolados: visão geral, materiais, planejamento, modo escuro, largura 320/800/1200 e abertura do editor de metadados. Corrigida compressão de campos do planejamento em tela estreita; corpo sem overflow horizontal a 320 px. Dados sintéticos nunca enviados ao servidor e página temporária removida antes do pacote. Sem teste físico de tablet ou compilação Android nesta etapa.
