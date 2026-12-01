export type TutorialTopicId =
  | 'diary'
  | 'affinity'
  | 'relationships'
  | 'careers'
  | 'ai'
  | 'home_city_needs';

export interface TutorialGuideSection {
  heading: string;
  text: string;
}

export interface TutorialTopic {
  id: TutorialTopicId;
  title: string;
  emoji: string;
  badge: string;
  accentBg: string;
  accentBorder: string;
  accentText: string;
  popupSummary: string;
  popupBullets: string[];
  guideSections: TutorialGuideSection[];
}

export const TUTORIAL_STORAGE_KEY = 'cantinho_pet_dismissed_tutorials_v1';

export const TUTORIAL_TOPICS: TutorialTopic[] = [
  {
    id: 'diary',
    title: 'Diário Secreto',
    emoji: '📔',
    badge: 'Privacidade & Risco',
    accentBg: 'bg-rose-50',
    accentBorder: 'border-rose-200',
    accentText: 'text-rose-900',
    popupSummary:
      'O diário guarda pensamentos íntimos do seu pet. Você pode pedir permissão para ler ou arriscar espiar escondido conforme a rotina dele.',
    popupBullets: [
      'Pedir leitura tem chance baseada na Afinidade; se recusar, você perde -3 de Afinidade.',
      'Com o pet fora de casa (no quintal), dá para ler rápido sem flagra imediato, mas feche antes de ele entrar.',
      'Durante o sono (especialmente sono profundo), o risco começa baixo e sobe quanto mais tempo ficar aberto (flagra: -15 Afinidade).',
      'Se o pet estiver na cidade ou trabalhando, o diário fica trancado com cadeado; falhar no clipe ativa espera de 30 min.',
    ],
    guideSections: [
      {
        heading: 'Pedir Permissão vs. Recusa',
        text: 'Quanto maior a Afinidade, maior a chance de o pet liberar a leitura sem problemas. Se ele ainda não confiar o suficiente e recusar, a relação sofre -3 de Afinidade.',
      },
      {
        heading: 'Olhar Escondido por Ambiente e Cômodo',
        text: 'Se o pet estiver acordado dentro de casa e puder ver você perto do diário, o flagra acontece na hora. Se ele estiver fora da casa (no quintal ou na calçada), você consegue abrir e ler rapidamente sem flagra enquanto ele permanecer do lado de fora.',
      },
      {
        heading: 'Sono Leve, Sono Profundo e Tempo Aberto',
        text: 'Quando o pet está dormindo, você pode espiar rapidamente. Em sono profundo a chance inicial de acordar é bem baixa, mas o risco aumenta progressivamente a cada segundo que o diário permanece aberto — leia rápido e feche antes de levar flagra (-15 Afinidade e humor emburrado).',
      },
      {
        heading: 'Tranca Fora de Casa e Clipe (30 min)',
        text: 'Enquanto o pet trabalha ou passeia pela cidade, o diário fica trancado com cadeado. Você pode tentar arrombar usando o minigame de clipe, mas se quebrar o clipe, estourar o tempo ou o cadeado emperrar, é preciso aguardar 30 minutos para tentar novamente.',
      },
    ],
  },
  {
    id: 'affinity',
    title: 'Afinidade',
    emoji: '💗',
    badge: 'Vínculo & Confiança',
    accentBg: 'bg-pink-50',
    accentBorder: 'border-pink-200',
    accentText: 'text-pink-900',
    popupSummary:
      'A Afinidade mede o quanto seu pet confia e gosta de você, influenciando falas, humor, abertura do diário e reações no dia a dia.',
    popupBullets: [
      'Sobe com carinho, elogios, refeições, cuidados com a casa, ligações atendidas e conversas no chat.',
      'Cai com negligência prolongada ou vacilos no Diário Secreto (recusa -3, flagra -15).',
      'Se zerar (0), o pet reage de forma hostil no Chat com IA, mas conversar com calma reduz a resistência e recupera 10 a 20 pontos.',
      'Após um flagra no diário, pedir desculpa no chat recupera 10 a 15 pts na 1ª vez; reincidir antes de 30 min bloqueia o perdão.',
    ],
    guideSections: [
      {
        heading: 'Como Ganhar e Perder Afinidade',
        text: 'Interações positivas como fazer carinho, elogiar, servir comida caseira, limpar a casa, atender ligações e conversar aumentam a Afinidade. Falta de atenção, fome extrema ou tentar ler o diário escondido reduzem o vínculo.',
      },
      {
        heading: 'Recuperação no Chat com IA (Afinidade 0)',
        text: 'Quando a Afinidade chega a 0, a resistência do pet no chat sobe e ele responde de forma ríspida e defensiva. Mensagens sinceras, pedidos de desculpas e paciência diminuem essa resistência gradualmente até recuperar de 10 a 20 pontos de Afinidade.',
      },
      {
        heading: 'Perdão e Janela de 30 Minutos',
        text: 'Ao ser pego lendo o Diário Secreto (-15 Afinidade), pedir desculpa no chat permite acalmar a barrinha de Apaziguando e recuperar cerca de 10 a 15 pontos na primeira ocorrência. Se for pego novamente em menos de 30 minutos, o pedido de desculpa não funciona até passar 30 minutos desde o flagra anterior.',
      },
    ],
  },
  {
    id: 'relationships',
    title: 'Relacionamentos',
    emoji: '💞',
    badge: 'Moradores & Cidade',
    accentBg: 'bg-violet-50',
    accentBorder: 'border-violet-200',
    accentText: 'text-violet-900',
    popupSummary:
      'Conheça os vizinhos da cidade no Parque, nas ruas ou visitando casas para evoluir laços de Amizade, Romance ou Atrito.',
    popupBullets: [
      'A barra de afinidade fica visível no topo da conversa, junto das falas e do feedback de pontos.',
      'Toque na foto/avatar do personagem sempre que quiser abrir ou fechar a ficha completa.',
      'Depois de cumprimentar e conversar, use o botão "Tchau" para encerrar o papo.',
      'Variar assuntos evita saturação (pausa de 30 min) e libera convites ao Parque, namoro e morar junto.',
    ],
    guideSections: [
      {
        heading: 'Conversas, Ficha no Avatar e Botão "Tchau"',
        text: 'Durante encontros na cidade ou no parque, o modal destaca as falas trocadas e a evolução da afinidade no topo. Para consultar personalidade, histórico e gostos sem poluir a conversa, clique diretamente na foto/avatar do morador. Ao terminar, clique em "Tchau".',
      },
      {
        heading: 'Eixos e Evolução de Vínculo',
        text: 'Suas ações (Conversar, Elogiar, Piada, Paquera ou Rude) alteram Amizade, Romance e Atrito. Evite repetir a mesma fala em sequência para não saturar a conversa — se insistir demais quando o morador cansar, ele entra em pausa de 30 minutos.',
      },
      {
        heading: 'Passeios, Namoro e Morar Junto',
        text: 'Ao aprofundar a amizade ou o romance, você desbloqueia ações exclusivas, convites para passear no Parque e, nos estágios mais avançados com Casa Nível 3+, o convite para morar junto.',
      },
    ],
  },
  {
    id: 'careers',
    title: 'Carreiras e Minigames',
    emoji: '💼',
    badge: 'Trabalho & Progressão',
    accentBg: 'bg-amber-50',
    accentBorder: 'border-amber-200',
    accentText: 'text-amber-950',
    popupSummary:
      'Garanta moedas com bicos rápidos ou assine um contrato de carreira para subir de cargo e multiplicar recompensas.',
    popupBullets: [
      'Cada dia traz vagas e bicos diferentes; você só pode manter 1 contrato de carreira ativo por vez.',
      'Para bater o ponto diário (00:00–23:59), faça 1 turno de trabalho OU 3 minigames no dia.',
      'Dias seguidos de presença aumentam sua ofensiva e bônus; 3 faltas em 7 dias corridos causam demissão.',
      'Nos Níveis 1 e 2 basta acumular XP; a partir do Nível 3 a promoção exige requisitos da área.',
    ],
    guideSections: [
      {
        heading: 'Vagas Diárias e Contrato Único',
        text: 'Os estabelecimentos da cidade oferecem vagas diárias e bicos rápidos (que usam cargas recarregáveis). Você pode manter apenas um contrato fixo ativo por vez — para trocar de área, é necessário encerrar o contrato atual.',
      },
      {
        heading: 'Presença Diária: 3 Minigames ou 1 Turno',
        text: 'O ponto do dia é validado quando você conclui 1 turno da carreira OU completa 3 minigames válidos no mesmo dia. Mantenha a frequência para alimentar sua ofensiva de dias seguidos e aumentar os bônus de ganhos e XP.',
      },
      {
        heading: 'Faltas e Requisitos a partir do Nível 3',
        text: 'Ficar sem registrar presença gera falta no calendário de 7 dias corridos (3 faltas levam à demissão). Para subir aos Níveis 1 e 2 só é preciso XP, mas do Nível 3 em diante cada carreira passa a cobrar requisitos próprios, como habilidades, livros lidos, instrumentos ou bancadas em casa.',
      },
    ],
  },
  {
    id: 'ai',
    title: 'IA & Memória',
    emoji: '✨',
    badge: 'Conversa Viva',
    accentBg: 'bg-sky-50',
    accentBorder: 'border-sky-200',
    accentText: 'text-sky-900',
    popupSummary:
      'O chat conecta você diretamente à personalidade do seu pet, usando memória dos acontecimentos recentes e humor atual.',
    popupBullets: [
      'Cada mensagem consome 1 ponto de Bateria Social (recarrega com o tempo ou com café).',
      'O pet lembra eventos recentes da casa, clima, broncas, passeios e conversas anteriores.',
      'Descobertas feitas no computador podem ser questionadas na Galeria para gerar diálogos extras.',
      'Sem chave Gemini ou preferindo offline, ative o Modo Sem IA (Local) nas Configurações.',
    ],
    guideSections: [
      {
        heading: 'Dinâmica de Conversa e Tom',
        text: 'As respostas variam conforme traços de personalidade, fome, energia, carinho e resistência atual. Falar com gentileza ajuda a acalmar um pet emburrado e até recuperar afinidade zerada.',
      },
      {
        heading: 'Memória do Dia, Eventos e Diário',
        text: 'Ações importantes — como comida queimada, visitas no parque, livros lidos, bagunça ou flagras no diário — alimentam a memória de curto e longo prazo do pet, refletindo nas conversas e nas páginas que ele escreve.',
      },
      {
        heading: 'Descobertas e Modo Local',
        text: 'Quando o pet pesquisa algo novo por curiosidade, você pode perguntar sobre o tema direto pela Galeria. Você também pode configurar sua chave Gemini ou alternar para o Modo Sem IA em Configurações a qualquer momento.',
      },
    ],
  },
  {
    id: 'home_city_needs',
    title: 'Casa, Cidade e Necessidades',
    emoji: '🏡',
    badge: 'Rotina & Exploração',
    accentBg: 'bg-emerald-50',
    accentBorder: 'border-emerald-200',
    accentText: 'text-emerald-950',
    popupSummary:
      'Equilibre as necessidades do pet em casa e explore as calçadas da cidade para fazer compras, trabalhar e visitar vizinhos.',
    popupBullets: [
      'Acompanhe Fome, Energia, Higiene, Diversão, Banheiro e Saúde; clique em móveis ou no pet para agir.',
      'Pelo portão ou atalho da Cidade, navegue pelas calçadas entre lojas, Parque, Prefeitura e Laboratório.',
      'No Bairro, clique em qualquer casa vizinha para caminhar até lá e tocar em "Bater na Porta".',
      'Mantenha contas pagas no Correio e limpe bagunças para aumentar o conforto e evitar cortes.',
    ],
    guideSections: [
      {
        heading: 'Cuidados Básicos e Conforto da Casa',
        text: 'Fome, Energia, Higiene, Diversão, Banheiro e Saúde afetam o humor e os pontos de Felicidade do pet. Use geladeira, fogão, cama, chuveiro, jardim, estante e ferramentas para manter tudo funcionando.',
      },
      {
        heading: 'Navegação na Cidade e Locais',
        text: 'No Mapa da Cidade, toque em qualquer ponto ou calçada para levar seu pet andando até o Mercadinho, Cafeteria (janela especial às 18h), Lojas, Parque, Prefeitura ou Laboratório.',
      },
      {
        heading: 'Chegar às Casas e "Bater na Porta"',
        text: 'Quer visitar um vizinho? Selecione uma casa residencial no mapa da cidade para caminhar até a porta e clique em "Bater na Porta" para entrar, conversar no ambiente dele e fortalecer o relacionamento.',
      },
    ],
  },
];

export const TUTORIAL_TOPICS_BY_ID: Record<TutorialTopicId, TutorialTopic> = TUTORIAL_TOPICS.reduce(
  (acc, topic) => {
    acc[topic.id] = topic;
    return acc;
  },
  {} as Record<TutorialTopicId, TutorialTopic>
);

const VALID_TOPIC_IDS = new Set<TutorialTopicId>(TUTORIAL_TOPICS.map((t) => t.id));

export function sanitizeDismissedTutorials(raw: unknown): TutorialTopicId[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<TutorialTopicId>();
  const out: TutorialTopicId[] = [];
  for (const item of raw) {
    if (typeof item === 'string' && VALID_TOPIC_IDS.has(item as TutorialTopicId)) {
      const id = item as TutorialTopicId;
      if (!seen.has(id)) {
        seen.add(id);
        out.push(id);
      }
    }
  }
  return out;
}

export function loadDismissedTutorials(): TutorialTopicId[] {
  try {
    const raw = localStorage.getItem(TUTORIAL_STORAGE_KEY);
    if (!raw) return [];
    return sanitizeDismissedTutorials(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function saveDismissedTutorials(ids: TutorialTopicId[]): void {
  try {
    const clean = sanitizeDismissedTutorials(ids);
    localStorage.setItem(TUTORIAL_STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // Ignore storage errors
  }
}

export function dismissTutorialTopic(
  current: TutorialTopicId[],
  topicId: TutorialTopicId
): TutorialTopicId[] {
  const next = current.includes(topicId) ? current : [...current, topicId];
  saveDismissedTutorials(next);
  return next;
}

export function resetDismissedTutorials(): TutorialTopicId[] {
  try {
    localStorage.removeItem(TUTORIAL_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  return [];
}
