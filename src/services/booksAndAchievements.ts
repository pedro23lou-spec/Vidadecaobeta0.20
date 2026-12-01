import type {
  AchievementDefinition,
  AchievementUnlockMap,
  BookDefinition,
  BookProgressEntry,
  FloorVoucherItem,
  FoodItemId,
  FridgeInventory,
  FurnitureType,
  IngredientId,
  InventoryCategoryKey,
  PantryInventory,
  SeedType,
} from '../types/game';

export const BOOK_CHAPTER_COOLDOWN_MS = 30 * 60 * 1000; // 30 minutos reais
export const BOOK_CHAPTER_XP = 18;
export const BOOK_CHAPTER_FUN = 6;
export const BOOK_COMPLETE_BONUS_XP = 45;
export const BOOK_COMPLETE_BONUS_CAREER_XP = 25;

export const BOOK_CATALOG: BookDefinition[] = [
  {
    id: 'book_gears_logic',
    title: 'O Código das Engrenagens',
    categoryLabel: 'Lógica',
    skillKey: 'mecanica',
    careerXpBonus: 18,
    price: 85,
    emoji: '⚙️',
    description: 'Fundamentos de engrenagens, circuitos e raciocínio lógico aplicado.',
    chapters: [
      {
        chapterNumber: 1,
        title: 'Relação entre Roda e Pinhão',
        excerpt: 'Quando uma engrenagem menor gira uma maior, a rotação diminui, mas o torque e a precisão aumentam.',
        question: 'Ao conectar uma engrenagem pequena (motora) a uma engrenagem grande, o que acontece?',
        options: [
          'A velocidade cai e a força (torque) aumenta',
          'Ambas giram no mesmo sentido sempre',
          'A força desaparece completamente',
        ],
        correctIndex: 0,
      },
      {
        chapterNumber: 2,
        title: 'Sequências Binárias e Estados',
        excerpt: 'Portas lógicas AND só liberam passagem quando todas as condições de entrada são verdadeiras.',
        question: 'Numa porta lógica AND com entradas 1 e 0, qual é a saída?',
        options: ['1 (Verdadeiro)', '0 (Falso)', 'Fica em curto-circuito'],
        correctIndex: 1,
      },
      {
        chapterNumber: 3,
        title: 'Diagnóstico em Camadas',
        excerpt: 'Antes de trocar uma peça inteira, verifique primeiro a fonte de energia e as conexões simples.',
        question: 'Qual é o primeiro passo mais lógico ao diagnosticar um aparelho que não liga?',
        options: [
          'Desmontar o motor inteiro sem testar',
          'Pintar a carcaça por fora',
          'Verificar energia, cabo e conexões básicas',
        ],
        correctIndex: 2,
      },
      {
        chapterNumber: 4,
        title: 'Folga e Atrito Mecânico',
        excerpt: 'Lubrificação adequada reduz o aquecimento e evita que o desgaste leve o aparelho à falha precoce.',
        question: 'Por que a falta de lubrificação acelera o defeito em peças móveis?',
        options: [
          'Porque aumenta o atrito e o desgaste térmico',
          'Porque deixa o metal mais leve',
          'Porque melhora o isolamento elétrico',
        ],
        correctIndex: 0,
      },
      {
        chapterNumber: 5,
        title: 'Síntese de Sistemas',
        excerpt: 'Sistemas confiáveis combinam manutenção preventiva com testes pequenos e frequentes.',
        question: 'O que garante maior vida útil a qualquer máquina ou sistema lógico?',
        options: [
          'Ignorar pequenos ruídos até quebrar',
          'Manutenção preventiva e testes periódicos',
          'Usar acima do limite sem pausa',
        ],
        correctIndex: 1,
      },
    ],
  },
  {
    id: 'book_grandma_flavors',
    title: 'Sabores da Vovó & Temperos',
    categoryLabel: 'Culinária',
    skillKey: 'culinaria',
    careerXpBonus: 16,
    price: 90,
    emoji: '🍲',
    description: 'Segredos de panela, ponto exato do refogado e ervas que transformam qualquer prato.',
    chapters: [
      {
        chapterNumber: 1,
        title: 'A Ordem do Refogado',
        excerpt: 'Cebola entra antes do alho no azeite morno para dourar doce sem deixar o alho amargar.',
        question: 'Por que o alho costuma entrar depois da cebola no refogado?',
        options: [
          'Para não queimar rápido e amargar',
          'Porque o alho esfria a panela',
          'Para deixar a cebola crua',
        ],
        correctIndex: 0,
      },
      {
        chapterNumber: 2,
        title: 'Sal em Camadas',
        excerpt: 'Temperar aos poucos em cada etapa realça o sabor natural sem salgar demais no final.',
        question: 'Qual a melhor técnica para acertar o sal de uma sopa ou molho?',
        options: [
          'Colocar tudo no final em fogo alto',
          'Ajustar em pequenas etapas e provar no fim',
          'Nunca usar sal em caldos',
        ],
        correctIndex: 1,
      },
      {
        chapterNumber: 3,
        title: 'Selando Proteínas e Peixes',
        excerpt: 'Frigideira bem aquecida cria crosta dourada e mantém o interior suculento.',
        question: 'Para grelhar um peixe sem desmanchar nem ressecar, deve-se:',
        options: [
          'Mexer sem parar com a panela fria',
          'Cobrir com água gelada',
          'Aquecer bem a grelha e virar com delicadeza',
        ],
        correctIndex: 2,
      },
      {
        chapterNumber: 4,
        title: 'Ervas Frescas vs. Secas',
        excerpt: 'Ervas secas liberam aroma no cozimento longo; folhas frescas vão no final para manter o frescor.',
        question: 'Quando é ideal adicionar salsinha ou manjericão fresco ao prato?',
        options: [
          'Nos minutos finais ou ao finalizar',
          'Antes mesmo de acender o fogo',
          'Congelando na tampa',
        ],
        correctIndex: 0,
      },
      {
        chapterNumber: 5,
        title: 'Equilíbrio de Acidez',
        excerpt: 'Algumas gotinhas de limão ou vinagre despertam pratos pesados e equilibram a gordura.',
        question: 'O que um toque leve de acidez faz em um prato rico e gorduroso?',
        options: [
          'Deixa o prato mais pesado',
          'Realça e equilibra os sabores',
          'Tira toda a cor do alimento',
        ],
        correctIndex: 1,
      },
    ],
  },
  {
    id: 'book_midnight_chords',
    title: 'Acordes da Madrugada',
    categoryLabel: 'Música',
    skillKey: 'musica',
    careerXpBonus: 18,
    price: 95,
    emoji: '🎸',
    description: 'Manual acolhedor sobre tríades, ritmo constante e escuta musical.',
    chapters: [
      {
        chapterNumber: 1,
        title: 'O Pulso Antes das Notas',
        excerpt: 'Mesmo uma única nota tocada no tempo certo soa mais musical do que dez notas apressadas.',
        question: 'O que mais ajuda um iniciante a soar bem logo nas primeiras práticas?',
        options: [
          'Manter o pulso rítmico constante',
          'Tocar o mais rápido possível',
          'Desafinar duas cordas',
        ],
        correctIndex: 0,
      },
      {
        chapterNumber: 2,
        title: 'Formando a Tríade Maior',
        excerpt: 'Uma tríade maior combina tônica, terça maior e quinta justa — som aberto e luminoso.',
        question: 'Quantas notas essenciais formam uma tríade básica?',
        options: ['Duas notas', 'Três notas', 'Sete notas'],
        correctIndex: 1,
      },
      {
        chapterNumber: 3,
        title: 'Dinâmica e Respiração',
        excerpt: 'Alternar momentos suaves e intensos cria emoção e evita monotonia numa canção.',
        question: 'O que significa "dinâmica" na música?',
        options: [
          'Mudar o nome do instrumento',
          'Trocar a afinação no meio do compasso',
          'Variar a intensidade (forte e suave) com expressão',
        ],
        correctIndex: 2,
      },
      {
        chapterNumber: 4,
        title: 'Progressão Clássica IV–V–I',
        excerpt: 'A resolução do quinto grau de volta ao primeiro dá a sensação de chegar em casa.',
        question: 'Qual efeito a volta do acorde V para o acorde I provoca no ouvinte?',
        options: [
          'Sensação de resolução e fechamento',
          'Interrupção abrupta sem sentido',
          'Silêncio completo',
        ],
        correctIndex: 0,
      },
      {
        chapterNumber: 5,
        title: 'Ouvido Ativo em Conjunto',
        excerpt: 'Tocar bem não é só executar suas notas, mas ouvir o espaço que os outros instrumentos deixam.',
        question: 'O segredo de uma boa execução musical é:',
        options: [
          'Cobrir o som de todo mundo',
          'Ouvir o conjunto e encaixar o tempo',
          'Ignorar o compasso da melodia',
        ],
        correctIndex: 1,
      },
    ],
  },
  {
    id: 'book_making_friends',
    title: 'A Arte de Fazer Amigos',
    categoryLabel: 'Carisma / Social',
    skillKey: 'criatividade',
    careerXpBonus: 22,
    price: 100,
    emoji: '🤝',
    description: 'Escuta genuína, empatia e comunicação clara para fortalecer amizades e parcerias.',
    chapters: [
      {
        chapterNumber: 1,
        title: 'O Poder de Ouvir Primeiro',
        excerpt: 'Pessoas e pets se sentem acolhidos quando percebem atenção verdadeira ao que sentem.',
        question: 'Qual atitude cria conexão mais rápida numa conversa?',
        options: [
          'Ouvir com atenção antes de responder',
          'Interromper mudando de assunto',
          'Olhar só para o relógio',
        ],
        correctIndex: 0,
      },
      {
        chapterNumber: 2,
        title: 'Reconhecer Pequenos Esforços',
        excerpt: 'Um elogio sincero sobre algo específico vale muito mais do que frases genéricas.',
        question: 'Qual elogio fortalece mais o vínculo?',
        options: [
          'Falar qualquer coisa sem prestar atenção',
          'Valorizar um detalhe real que o outro fez',
          'Cobrar mais produtividade em seguida',
        ],
        correctIndex: 1,
      },
      {
        chapterNumber: 3,
        title: 'Limites com Gentileza',
        excerpt: 'Saber dizer "agora não posso" sem agressividade mantém o respeito nos dois lados.',
        question: 'Como manter amizade saudável quando alguém está cansado?',
        options: [
          'Insistir sem parar mesmo vendo exaustão',
          'Sumir sem dar explicação',
          'Respeitar o momento e combinar outra hora',
        ],
        correctIndex: 2,
      },
      {
        chapterNumber: 4,
        title: 'Desculpas Que Curam',
        excerpt: 'Assumir um erro de forma simples e mudar a atitude reconstrói a confiança.',
        question: 'O que torna um pedido de desculpas verdadeiro?',
        options: [
          'Reconhecer o erro e cuidar melhor depois',
          'Culpar a outra pessoa',
          'Fazer piada tentando apagar o assunto',
        ],
        correctIndex: 0,
      },
      {
        chapterNumber: 5,
        title: 'Constância no Carinho',
        excerpt: 'Amizades duradouras crescem nos pequenos gestos diários, não só nos grandes eventos.',
        question: 'O que sustenta uma parceria de longo prazo?',
        options: [
          'Lembrar só uma vez por mês',
          'Pequenos gestos frequentes de atenção',
          'Presentes caros sem convivência',
        ],
        correctIndex: 1,
      },
    ],
  },
  {
    id: 'book_counter_to_manager',
    title: 'Do Balcão à Gerência',
    categoryLabel: 'Gestão / Carreira',
    skillKey: 'mecanica',
    careerXpBonus: 36,
    price: 130,
    emoji: '💼',
    description: 'Organização de metas, finanças da casa e hábitos que preparam futuras promoções.',
    chapters: [
      {
        chapterNumber: 1,
        title: 'Prioridades do Dia',
        excerpt: 'Resolver primeiro o que evita prejuízo (contas e manutenção) libera tranquilidade para crescer.',
        question: 'Qual é a regra de ouro para organizar tarefas diárias?',
        options: [
          'Resolver primeiro urgências essenciais',
          'Fazer tudo ao mesmo tempo sem anotar',
          'Deixar contas vencerem para lembrar depois',
        ],
        correctIndex: 0,
      },
      {
        chapterNumber: 2,
        title: 'Reserva de Emergência',
        excerpt: 'Guardar parte dos ganhos evita passar aperto quando um eletro quebra ou chega uma conta.',
        question: 'Por que manter reserva de moedas é inteligente?',
        options: [
          'Para gastar tudo em itens supérfluos',
          'Para cobrir imprevistos, contas e reparos sem crise',
          'Para nunca comprar comida',
        ],
        correctIndex: 1,
      },
      {
        chapterNumber: 3,
        title: 'Qualidade Constante',
        excerpt: 'Quem entrega bem mesmo nas tarefas simples ganha confiança para cargos maiores.',
        question: 'O que mais destaca um profissional rumo à gerência?',
        options: [
          'Fazer rápido de qualquer jeito',
          'Transferir problemas para colegas',
          'Consistência e responsabilidade no que entrega',
        ],
        correctIndex: 2,
      },
      {
        chapterNumber: 4,
        title: 'Descanso Também Produz',
        excerpt: 'Trabalhar exausto derruba o rendimento e gera erros que custam caro.',
        question: 'O que acontece quando se ignora fome e energia por lucro rápido?',
        options: [
          'O desgaste e erros aumentam e a confiança cai',
          'O rendimento dobra automaticamente',
          'As necessidades desaparecem',
        ],
        correctIndex: 0,
      },
      {
        chapterNumber: 5,
        title: 'Visão de Longo Prazo',
        excerpt: 'Cada habilidade aprendida e cada livro concluído abre portas para promoções futuras.',
        question: 'Como construir crescimento sólido na carreira?',
        options: [
          'Parar de aprender após o primeiro emprego',
          'Somar estudo contínuo, prática e equilíbrio',
          'Depender apenas de sorte',
        ],
        correctIndex: 1,
      },
    ],
  },
  {
    id: 'book_silent_lake',
    title: 'Segredos do Lago Silencioso',
    categoryLabel: 'Pesca / Natureza',
    skillKey: 'pesca',
    careerXpBonus: 16,
    price: 80,
    emoji: '🎣',
    description: 'Leitura das marolinhas da água, paciência na fisgada e espécies raras do lago.',
    chapters: [
      {
        chapterNumber: 1,
        title: 'Observando a Superfície',
        excerpt: 'Círculos suaves na água revelam peixes se alimentando perto da margem.',
        question: 'O que ondas circulares calmas no lago costumam indicar?',
        options: [
          'Peixes ativos próximos à superfície',
          'Água congelada',
          'Falta total de oxigênio',
        ],
        correctIndex: 0,
      },
      {
        chapterNumber: 2,
        title: 'Tensão na Medida Certa',
        excerpt: 'Puxar com força demais estoura a linha; soltar demais deixa o peixe escapar.',
        question: 'Na fisgada, como manter a linha segura?',
        options: [
          'Puxar sem parar ignorando a tensão',
          'Equilibrar a tensão mantendo o anzol na zona verde',
          'Largar a vara na areia',
        ],
        correctIndex: 1,
      },
      {
        chapterNumber: 3,
        title: 'Horários das Espécies Nobres',
        excerpt: 'Peixes raros preferem águas tranquilas e pescadores que não perdem a calma.',
        question: 'O que mais atrai capturas melhores ao longo do tempo?',
        options: [
          'Bater na água fazendo barulho',
          'Desistir na primeira fisgada',
          'Persistência, nível de Pesca e calma no recolhimento',
        ],
        correctIndex: 2,
      },
      {
        chapterNumber: 4,
        title: 'Conservação Pós-Pesca',
        excerpt: 'Peixes frescos devem ir direto ao frio e passar pelo fogo antes de servir.',
        question: 'Qual o destino correto para o peixe recém-pescado?',
        options: [
          'Guardar na geladeira e cozinhar no fogão',
          'Servir cru direto do balde',
          'Deixar ao sol por horas',
        ],
        correctIndex: 0,
      },
      {
        chapterNumber: 5,
        title: 'A Lenda do Peixe-Dragão',
        excerpt: 'Dizem os antigos que o brilho dourado só aparece para quem respeita o ritmo do lago.',
        question: 'Qual lição resume a pesca no lago?',
        options: [
          'Pressa acima de tudo',
          'Paciência, observação e prática constante',
          'Pescar apenas quando a linha quebra',
        ],
        correctIndex: 1,
      },
    ],
  },
  {
    id: 'book_living_garden',
    title: 'Mãos na Terra: Horta Viva',
    categoryLabel: 'Jardinagem',
    skillKey: 'jardinagem',
    careerXpBonus: 16,
    price: 85,
    emoji: '🌱',
    description: 'Solo fértil, rega no momento certo e colheita saudável para o quintal e cozinha.',
    chapters: [
      {
        chapterNumber: 1,
        title: 'Solo Solto e Respirando',
        excerpt: 'Raízes crescem fortes quando a terra não está compactada e recebe umidade regular.',
        question: 'O que as raízes precisam além de água no canteiro?',
        options: [
          'Terra arejada com nutrientes',
          'Pedras cobrindo toda a semente',
          'Água salgada',
        ],
        correctIndex: 0,
      },
      {
        chapterNumber: 2,
        title: 'O Ritmo da Rega',
        excerpt: 'Regar a semente ativa a germinação; esquecer a rega estaciona o crescimento.',
        question: 'O que faz uma semente evoluir até o ponto de colheita?',
        options: [
          'Ficar sem água indefinidamente',
          'Manter o canteiro ou vaso bem regado',
          'Arrancar o broto no dia seguinte',
        ],
        correctIndex: 1,
      },
      {
        chapterNumber: 3,
        title: 'Plantas Dentro de Casa',
        excerpt: 'Vasos bem cuidados purificam o clima da casa e aumentam o conforto do lar.',
        question: 'Qual benefício extra dos vasos cuidados dentro de casa?',
        options: [
          'Aumentam a conta de energia elétrica',
          'Bloqueiam a passagem das portas',
          'Elevam o aconchego e o bem-estar do pet',
        ],
        correctIndex: 2,
      },
      {
        chapterNumber: 4,
        title: 'Da Horta para a Panela',
        excerpt: 'Cenouras e tomates frescos viram base para sopas nutritivas e yakisobas no fogão.',
        question: 'Qual utilidade dos legumes colhidos na horta?',
        options: [
          'Viram ingredientes frescos para receitas no Fogão',
          'Servem apenas como piso',
          'Não podem ser usados em receitas',
        ],
        correctIndex: 0,
      },
      {
        chapterNumber: 5,
        title: 'Colhendo Girassóis e Frutos Dourados',
        excerpt: 'Flores trazem inspiração e frutos raros recompensam quem expandiu o quintal.',
        question: 'O que simboliza uma horta florida e produtiva?',
        options: [
          'Desperdício de espaço',
          'Cuidado constante que alimenta, alegra e rende moedas',
          'Falta de água',
        ],
        correctIndex: 1,
      },
    ],
  },
  {
    id: 'book_free_strokes',
    title: 'Traços & Cores Livres',
    categoryLabel: 'Arte / Criatividade',
    skillKey: 'criatividade',
    careerXpBonus: 18,
    price: 95,
    emoji: '🎨',
    description: 'Composição visual, contraste de cores e como criar pinturas cheias de personalidade.',
    chapters: [
      {
        chapterNumber: 1,
        title: 'Brincando com Contraste',
        excerpt: 'Cores quentes perto de fundos frios saltam aos olhos e dão vida à cena.',
        question: 'Como destacar o elemento principal de uma pintura?',
        options: [
          'Criando contraste de cor ou luz com o fundo',
          'Pintando tudo exatamente da mesma cor',
          'Escondendo o desenho fora da tela',
        ],
        correctIndex: 0,
      },
      {
        chapterNumber: 2,
        title: 'Formas Simples Primeiro',
        excerpt: 'Todo desenho complexo nasce da união de círculos, linhas e curvas simples.',
        question: 'Qual é uma boa estratégia antes de detalhar um desenho?',
        options: [
          'Começar pelos menores cílios sem esboço',
          'Estruturar com formas básicas e ir detalhando',
          'Apagar tudo a cada 5 segundos',
        ],
        correctIndex: 1,
      },
      {
        chapterNumber: 3,
        title: 'Pintando em Parceria',
        excerpt: 'Quando dois artistas desenham no mesmo quadro, somam imaginação sem apagar o outro.',
        question: 'Em uma obra colaborativa, o que preserva a magia da parceria?',
        options: [
          'Cobrir o esboço do colega de branco',
          'Jogar a tela fora',
          'Completar e valorizar os traços originais do parceiro',
        ],
        correctIndex: 2,
      },
      {
        chapterNumber: 4,
        title: 'Luz do Dia, Tarde e Noite',
        excerpt: 'O horário muda completamente o humor: azuis profundos à noite, dourados no pôr do sol.',
        question: 'Quais tons combinam mais com uma cena de entardecer?',
        options: [
          'Laranja dourado, violeta e rosa suave',
          'Apenas cinza escuro uniforme',
          'Verde neon absoluto',
        ],
        correctIndex: 0,
      },
      {
        chapterNumber: 5,
        title: 'Assinando a Obra',
        excerpt: 'Assinar o quadro marca o momento vivido e transforma o desenho em memória na parede.',
        question: 'O que fazer com uma obra especial terminada no cavalete?',
        options: [
          'Deixar invisível sem salvar',
          'Expor na parede da casa ou guardar na galeria',
          'Trocar por poeira',
        ],
        correctIndex: 1,
      },
    ],
  },
  {
    id: 'book_ancient_riddles',
    title: 'Enigmas da Cidade Antiga',
    categoryLabel: 'Lógica Avançada',
    skillKey: 'mecanica',
    careerXpBonus: 26,
    price: 145,
    emoji: '🧩',
    description: 'Dedução avançada, padrões ocultos e quebra-cabeças mentais para mentes curiosas.',
    chapters: [
      {
        chapterNumber: 1,
        title: 'Eliminação de Impossibilidades',
        excerpt: 'Quando três pistas apontam para quatro portas, descartar as contraditórias revela a única saída.',
        question: 'Se apenas uma afirmação é verdadeira e duas se contradizem, o que sabemos?',
        options: [
          'A afirmação verdadeira está entre as duas opostas',
          'Todas são verdadeiras',
          'Não existe lógica possível',
        ],
        correctIndex: 0,
      },
      {
        chapterNumber: 2,
        title: 'Padrões Progressivos',
        excerpt: 'Sequências como 2, 6, 12, 20 crescem somando +4, +6, +8 em cada salto.',
        question: 'Na sequência 2, 6, 12, 20, qual é o próximo número?',
        options: ['24', '30', '28'],
        correctIndex: 1,
      },
      {
        chapterNumber: 3,
        title: 'O Relógio Invertido',
        excerpt: 'Observar simetrias permite decifrar mensagens espelhadas com rapidez.',
        question: 'Qual ferramenta mental resolve enigmas visuais simétricos?',
        options: [
          'Adivinhar de olhos fechados',
          'Ignorar metade dos símbolos',
          'Comparar eixos e repetir o padrão invertido',
        ],
        correctIndex: 2,
      },
      {
        chapterNumber: 4,
        title: 'Pensamento Lateral',
        excerpt: 'Muitas charadas falham por assumirmos uma restrição que não existe no enunciado.',
        question: 'O que o pensamento lateral incentiva na solução de enigmas?',
        options: [
          'Questionar premissas ocultas e testar novos ângulos',
          'Repetir a mesma tentativa errada 20 vezes',
          'Desistir sem ler a pergunta toda',
        ],
        correctIndex: 0,
      },
      {
        chapterNumber: 5,
        title: 'O Cofre do Observatório',
        excerpt: 'Quem domina lógica une observação paciente, cálculo limpo e calma sob pressão.',
        question: 'Qual combinação resume um ótimo solucionador de enigmas?',
        options: [
          'Impulsividade e pressa',
          'Calma, dedução e verificação das pistas',
          'Decorar respostas sem entender',
        ],
        correctIndex: 1,
      },
    ],
  },
  {
    id: 'book_three_instruments_symphony',
    title: 'Sinfonia para Três Instrumentos',
    categoryLabel: 'Música Avançada',
    skillKey: 'musica',
    careerXpBonus: 30,
    price: 160,
    emoji: '🎼',
    description: 'Arranjos para violão, teclado e bateria tocarem juntos com harmonia profissional.',
    chapters: [
      {
        chapterNumber: 1,
        title: 'Dividindo as Frequências',
        excerpt: 'Cada instrumento brilha quando ocupa sua região sonora sem brigar com o outro.',
        question: 'Como evitar que violão, piano e bateria fiquem embolados juntos?',
        options: [
          'Separar papéis e regiões de frequência de cada um',
          'Tocar todos exatamente na mesma oitava no máximo',
          'Silenciar a bateria no meio da música',
        ],
        correctIndex: 0,
      },
      {
        chapterNumber: 2,
        title: 'Bateria como Fundação',
        excerpt: 'Bumbo marca o peso do compasso; caixa e chimbal dão balanço e direção ao grupo.',
        question: 'Qual papel principal da bateria no trio musical?',
        options: [
          'Fazer solos de melodia aguda',
          'Sustentar o pulso e o groove do arranjo',
          'Substituir as letras da música',
        ],
        correctIndex: 1,
      },
      {
        chapterNumber: 3,
        title: 'Teclado Preenchendo Harmonias',
        excerpt: 'Aberturas limpas no piano criam o tapete harmônico onde a melodia repousa.',
        question: 'O que o teclado oferece de especial em um arranjo completo?',
        options: [
          'Somente ruído percussivo',
          'Apenas uma nota por música',
          'Cobertura harmônica ampla entre graves e agudos',
        ],
        correctIndex: 2,
      },
      {
        chapterNumber: 4,
        title: 'Contraponto entre Melodias',
        excerpt: 'Quando um instrumento descansa numa nota longa, outro responde com uma frase curta.',
        question: 'O que é "pergunta e resposta" entre instrumentos?',
        options: [
          'Diálogo rítmico e melódico onde cada um tem seu momento',
          'Erro de gravação',
          'Tocarem dois tons completamente aleatórios',
        ],
        correctIndex: 0,
      },
      {
        chapterNumber: 5,
        title: 'Clímax e Finalização',
        excerpt: 'Nos níveis altos, cada acorde ressoa limpo, firme e integrado numa sinfonia inesquecível.',
        question: 'O que coroa uma grande apresentação em trio?',
        options: [
          'Acelerar descontroladamente no último compasso',
          'Construir clímax conjunto e resolver no tempo exato',
          'Desligar todos os instrumentos sem aviso',
        ],
        correctIndex: 1,
      },
    ],
  },
];

export const BOOK_CATALOG_MAP: Record<string, BookDefinition> = BOOK_CATALOG.reduce(
  (acc, book) => {
    acc[book.id] = book;
    return acc;
  },
  {} as Record<string, BookDefinition>
);

export function createInitialBookProgress(): Record<string, BookProgressEntry> {
  const map: Record<string, BookProgressEntry> = {};
  for (const book of BOOK_CATALOG) {
    map[book.id] = { owned: false, chaptersRead: 0, nextReadAt: 0 };
  }
  return map;
}

export function sanitizeBookProgress(raw: unknown): Record<string, BookProgressEntry> {
  const base = createInitialBookProgress();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Record<string, unknown>;
  for (const book of BOOK_CATALOG) {
    const entry = obj[book.id];
    if (entry && typeof entry === 'object') {
      const e = entry as Partial<BookProgressEntry>;
      base[book.id] = {
        owned: Boolean(e.owned),
        chaptersRead:
          typeof e.chaptersRead === 'number' && Number.isFinite(e.chaptersRead)
            ? Math.max(0, Math.min(5, Math.floor(e.chaptersRead)))
            : 0,
        nextReadAt:
          typeof e.nextReadAt === 'number' && Number.isFinite(e.nextReadAt)
            ? Math.max(0, e.nextReadAt)
            : 0,
        completedAt:
          typeof e.completedAt === 'number' && Number.isFinite(e.completedAt)
            ? e.completedAt
            : undefined,
      };
    }
  }
  return base;
}

export function countCompletedBooks(progress: Record<string, BookProgressEntry>): number {
  return BOOK_CATALOG.filter((b) => (progress[b.id]?.chaptersRead ?? 0) >= 5).length;
}

export function countOwnedBooks(progress: Record<string, BookProgressEntry>): number {
  return BOOK_CATALOG.filter((b) => Boolean(progress[b.id]?.owned)).length;
}

// ============================================================================
// CONQUISTAS (VINCULADAS A OBJETOS INTERATIVOS REAIS OU INSISTÊNCIA REPETIDA)
// ============================================================================

export const ACHIEVEMENT_CATALOG: AchievementDefinition[] = [
  {
    id: 'ach_teimoso_insistencia',
    title: 'Insistência Premiada',
    description: 'Insistiu com o pet depois que ele recusou uma tarefa e tentou convencê-lo.',
    emoji: '😤',
    categoryLabel: 'Convivência',
    rewardCoins: 25,
    rewardHappiness: 11,
  },
  {
    id: 'ach_geladeira_inspector',
    title: 'Fiscal da Geladeira',
    description: 'Cutucou ou verificou a Geladeira várias vezes seguidas procurando novidades.',
    emoji: '🧊',
    categoryLabel: 'Objetos da Casa',
    rewardCoins: 20,
    rewardHappiness: 9,
  },
  {
    id: 'ach_teimoso_quebrado',
    title: 'Ainda Dá Pro Gasto?',
    description: 'Insistiu em testar um aparelho quebrado várias vezes seguidas em vez de consertar.',
    emoji: '⚡',
    categoryLabel: 'Objetos da Casa',
    rewardCoins: 25,
    rewardHappiness: 10,
  },
  {
    id: 'ach_banheiro_spam',
    title: 'Mania de Banho & Descarga',
    description: 'Acionou os itens do Banheiro repetidas vezes seguidas por pura curiosidade.',
    emoji: '🚿',
    categoryLabel: 'Objetos da Casa',
    rewardCoins: 20,
    rewardHappiness: 9,
  },
  {
    id: 'ach_music_clean',
    title: 'Afinando os Acordes',
    description: 'Alcançou o Nível 3 de Música e passou a tocar acordes limpos e afinados!',
    emoji: '🎶',
    categoryLabel: 'Música',
    rewardCoins: 60,
    rewardHappiness: 15,
  },
  {
    id: 'ach_music_virtuoso',
    title: 'Harmonia de Palco',
    description: 'Alcançou o Nível 6+ de Música liberando melodias e batidas harmoniosas!',
    emoji: '🎼',
    categoryLabel: 'Música',
    rewardCoins: 100,
    rewardHappiness: 24,
  },
  {
    id: 'ach_first_book_done',
    title: 'Leitor Dedicado',
    description: 'Concluiu os 5 capítulos de um livro na Estante da casa.',
    emoji: '📚',
    categoryLabel: 'Estante & Estudos',
    rewardCoins: 95,
    rewardHappiness: 15,
  },
  {
    id: 'ach_three_floors',
    title: 'Arquiteto do Cantinho',
    description: 'Reformou o piso de 3 cômodos da casa com novos estilos.',
    emoji: '🪵',
    categoryLabel: 'Reformas',
    rewardCoins: 80,
    rewardHappiness: 16,
  },
  {
    id: 'ach_collab_artist',
    title: 'Dupla de Pincel',
    description: 'Criou uma pintura em parceria com o pet no Cavalete.',
    emoji: '🖌️',
    categoryLabel: 'Arte',
    rewardCoins: 45,
    rewardHappiness: 14,
  },
  {
    id: 'ach_master_chef_fish',
    title: 'Peixe na Brasa',
    description: 'Preparou um Peixe Grelhado no Fogão usando um peixe pescado no lago.',
    emoji: '🐟',
    categoryLabel: 'Culinária',
    rewardCoins: 55,
    rewardHappiness: 14,
  },
];

export function sanitizeAchievements(raw: unknown): AchievementUnlockMap {
  if (!raw || typeof raw !== 'object') return {};
  const validIds = new Set(ACHIEVEMENT_CATALOG.map((a) => a.id));
  const out: AchievementUnlockMap = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (validIds.has(k) && typeof v === 'number' && Number.isFinite(v) && v > 0) {
      out[k] = v;
    }
  }
  return out;
}

// ============================================================================
// INVENTÁRIO CATEGORIZADO (CONTADORES POR CATEGORIA)
// ============================================================================

export type OwnedFurnitureInventory = Partial<Record<FurnitureType, number>>;

export function sanitizeOwnedFurnitureInventory(raw: unknown): OwnedFurnitureInventory {
  if (!raw || typeof raw !== 'object') return {};
  const out: OwnedFurnitureInventory = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
      out[k as FurnitureType] = Math.floor(v);
    }
  }
  return out;
}

export function sanitizeFloorVouchers(raw: unknown): FloorVoucherItem[] {
  if (!Array.isArray(raw)) return [];
  const validStyles = new Set(['taco', 'porcelanato', 'marmore', 'xadrez', 'cimento', 'carpete']);
  return raw
    .filter((item): item is FloorVoucherItem => Boolean(item && typeof item === 'object'))
    .filter((item) => validStyles.has(item.style) && typeof item.color === 'string')
    .map((item) => ({
      id: typeof item.id === 'string' && item.id ? item.id : `fv-${Math.random().toString(36).slice(2, 8)}`,
      style: item.style,
      color: item.color,
      price: typeof item.price === 'number' ? item.price : 70,
      purchasedAt: typeof item.purchasedAt === 'number' ? item.purchasedAt : Date.now(),
    }));
}

export function isInstrumentType(type: FurnitureType): boolean {
  return (
    type === 'acoustic_guitar' ||
    type === 'guitar_electric' ||
    type === 'guitar_pro' ||
    type === 'keyboard_basic' ||
    type === 'piano_upright' ||
    type === 'piano_grand' ||
    type === 'drums_basic' ||
    type === 'drums_rock' ||
    type === 'drums_pro'
  );
}

export function isConstructionType(type: FurnitureType): boolean {
  return (
    type === 'kitchen_sink' ||
    type === 'kitchen_counter' ||
    type === 'kitchen_stove' ||
    type === 'kitchen_stove_inox' ||
    type === 'stove_cooktop' ||
    type === 'stove_chef_luxury' ||
    type === 'shower_basic' ||
    type === 'shower_electric' ||
    type === 'bathtub' ||
    type === 'bathtub_hydro' ||
    type === 'ofuro' ||
    type === 'toilet_basic' ||
    type === 'toilet_modern' ||
    type === 'grass_tuft' ||
    type === 'pebble_stone' ||
    type === 'wildflower' ||
    type === 'bush'
  );
}

export function getInventoryCategoryCounts(params: {
  ownedFurniture: OwnedFurnitureInventory;
  floorVouchers: FloorVoucherItem[];
  fridgeInventory: FridgeInventory;
  pantryInventory: PantryInventory;
  seeds: Record<SeedType, number>;
  bookProgress: Record<string, BookProgressEntry>;
  hasToolkit: boolean;
  hasGardeningKit: boolean;
  hasFishingKit: boolean;
  ownedAccessoryCount: number;
}): Record<InventoryCategoryKey, number> {
  let moveis = 0;
  let construcao = params.floorVouchers.length;
  let livrosInstrumentos =
    countOwnedBooks(params.bookProgress) +
    (params.hasToolkit ? 1 : 0) +
    (params.hasGardeningKit ? 1 : 0) +
    (params.hasFishingKit ? 1 : 0) +
    params.ownedAccessoryCount;

  for (const [rawType, qty] of Object.entries(params.ownedFurniture)) {
    const count = Math.max(0, qty ?? 0);
    if (count <= 0) continue;
    const type = rawType as FurnitureType;
    if (isInstrumentType(type)) {
      livrosInstrumentos += count;
    } else if (isConstructionType(type)) {
      construcao += count;
    } else {
      moveis += count;
    }
  }

  let alimentos = 0;
  for (const key of Object.keys(params.fridgeInventory) as FoodItemId[]) {
    alimentos += Math.max(0, params.fridgeInventory[key] || 0);
  }
  for (const key of Object.keys(params.pantryInventory) as IngredientId[]) {
    alimentos += Math.max(0, params.pantryInventory[key] || 0);
  }
  for (const key of Object.keys(params.seeds) as SeedType[]) {
    livrosInstrumentos += Math.max(0, params.seeds[key] || 0);
  }

  return {
    moveis,
    construcao,
    alimentos,
    livros_instrumentos: livrosInstrumentos,
  };
}
