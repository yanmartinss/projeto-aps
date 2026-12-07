# Protótipos de interface — Sprint 2

Telas do **Portal do Condomínio** capturadas do sistema rodando com dados de demonstração.
Versão em PDF: [prototipos-sprint2.pdf](prototipos-sprint2.pdf).

## Fluxo de navegação

```
Login ─┬─ Criar conta (morador)
       ├─ Esqueci minha senha → síndico gera link → Redefinir senha
       │
       ├─ Morador (menu no topo)
       │    Início → Registrar ocorrência → Minhas ocorrências (detalhe e conversa)
       │           → Reservas → Encomendas → Assistente do regimento
       │
       ├─ Funcionário (barra lateral)
       │    Minhas atividades → Encomendas → Registrar / Minhas ocorrências
       │    → Comunicados → Passagem de turno → Assistente
       │
       └─ Síndico (barra lateral + busca com IA no topo)
            Dashboard → Ocorrências (quadro / lista / detalhe) → Reservas (calendário)
            → Atividades → Comunicados → Passagem de turno → Assistente
            → Regimento → Usuários
```

## Escolhas de design

- **Um perfil, um jeito de navegar.** O morador usa pouco e no celular: menu no topo com poucas opções. Síndico e funcionário trabalham no sistema o dia todo: barra lateral agrupada (Operação / Administração).
- **Paleta "papel quente"**: fundo creme, azul-petróleo como cor da marca e um acento ferrugem usado só para chamar atenção (urgências, pedidos). Títulos em Fraunces (serifada, acolhedora) e texto em Public Sans (legível).
- **Cor nunca sozinha**: urgência e status sempre aparecem com o texto ("Urgência alta", "Em execução").
- **Detalhe em painel lateral**: abrir uma ocorrência não tira o usuário da lista.
- **IA como apoio, não como decisão**: o que a IA escreve aparece marcado ("Resumo automático", "Entendido pela IA", "Fonte: Art. 5"); números e regras vêm do sistema.

## Telas

### 1. Login

Tela de entrada única para os três perfis. A foto do condomínio à esquerda dá identidade; o formulário fica à direita, com abas Entrar / Criar conta.

![Login](01-login.png)

Esqueci minha senha: sem envio de e-mail, o pedido vai para o síndico, que gera um link de redefinição.

![Login](03-esqueci-senha.png)

### 2. Cadastro de Usuário

O morador cria a própria conta informando nome, apartamento, e-mail e senha. Funcionários são cadastrados pelo síndico.

![Cadastro de Usuário](02-cadastro.png)

### 3. Início do Morador

Página inicial do morador: aviso de encomendas, atalhos para as ações mais comuns, chamados em aberto, próxima reserva e o mural de comunicados. O morador navega pelo menu no topo, mais simples.

![Início do Morador](04-morador-inicio.png)

### 4. Dashboard do Síndico

Painel do síndico: resumo do dia escrito pela IA em cima dos números calculados pelo sistema, indicadores, ocorrências críticas, próximas reservas e comunicados.

![Dashboard do Síndico](10-sindico-dashboard.png)

Busca com IA na barra superior: a frase vira filtros (mostrados como etiquetas) e os resultados aparecem logo abaixo.

![Dashboard do Síndico](20-sindico-busca-ia.png)

### 5. Gestão de Ocorrências (funcionalidade principal)

Quadro (kanban) por status: o síndico arrasta os cartões entre as colunas. Cores indicam a urgência, sempre com o texto junto.

![Gestão de Ocorrências (funcionalidade principal)](11-sindico-ocorrencias-quadro.png)

A mesma informação em lista detalhada, com filtros rápidos e busca por texto.

![Gestão de Ocorrências (funcionalidade principal)](12-sindico-ocorrencias-lista.png)

Detalhe em painel lateral: descrição, conversa com o morador, mudança de status e delegação a um funcionário.

![Gestão de Ocorrências (funcionalidade principal)](13-sindico-detalhe-ocorrencia.png)

### 6. Registrar Ocorrência e Minhas Ocorrências

O morador descreve o problema com as próprias palavras; a IA classifica categoria e urgência.

![Registrar Ocorrência e Minhas Ocorrências](05-morador-registrar-ocorrencia.png)

Lista dos chamados do morador com responsável, mensagens e tempo.

![Registrar Ocorrência e Minhas Ocorrências](06-morador-minhas-ocorrencias.png)

Detalhe do chamado com a conversa entre morador e síndico.

![Registrar Ocorrência e Minhas Ocorrências](06b-morador-detalhe-ocorrencia.png)

### 7. Reservas de Áreas Comuns

O morador escolhe a área e o dia; as regras (antecedência, conflito de datas) são verificadas pelo sistema.

![Reservas de Áreas Comuns](07-morador-reservas.png)

Calendário do síndico para aprovar ou recusar os pedidos.

![Reservas de Áreas Comuns](14-sindico-reservas.png)

### 8. Comunicados

O síndico descreve o aviso e a IA escreve um rascunho, que ele revisa antes de publicar.

![Comunicados](16-sindico-comunicados.png)

Funcionários e moradores leem os comunicados no mural.

![Comunicados](23-funcionario-comunicados.png)

### 9. Assistente do Regimento

Chat para tirar dúvidas sobre o regimento interno.

![Assistente do Regimento](09-morador-assistente.png)

A resposta sempre cita o artigo de onde saiu.

![Assistente do Regimento](09b-morador-assistente-resposta.png)

O síndico envia o PDF do regimento, que é indexado para o assistente.

![Assistente do Regimento](18-sindico-regimento.png)

### 10. Atividades da Equipe

O síndico atribui tarefas com prioridade e prazo aos funcionários.

![Atividades da Equipe](15-sindico-atividades.png)

O funcionário vê suas atividades, inicia e conclui.

![Atividades da Equipe](21-funcionario-minhas-atividades.png)

### 11. Passagem de Turno

Relatório do período escolhido, com o que aconteceu e o que ficou pendente para o próximo turno.

![Passagem de Turno](17-passagem-de-turno.png)

### 12. Encomendas

A portaria registra a encomenda pelo número do apartamento e marca quando é retirada.

![Encomendas](22-funcionario-encomendas.png)

O morador vê o que está esperando por ele e o que já retirou; também recebe o aviso no sino.

![Encomendas](08-morador-encomendas.png)

### 13. Usuários (Configurações)

Área administrativa: criação de contas de funcionário, ativação/desativação e pedidos de nova senha em destaque.

![Usuários (Configurações)](19-sindico-usuarios.png)
