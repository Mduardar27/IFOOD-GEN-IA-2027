// Banco de dados curado para o protótipo iFood Comer Fora — Concierge de Ocasião
const RESTAURANTS = [
  {
    id: "osteria-nonna",
    name: "Osteria Nonna Rosa",
    neighborhood: "Pinheiros",
    distanceKm: 0.8,
    cuisine: "Italiana Artesanal",
    priceTier: "$$$",
    avgPrice: "R$ 95/pessoa",
    rating: 4.9,
    reviewCount: 412,
    hours: "Ter a Dom • 12:00 às 23:30",
    address: "Rua dos Pinheiros, 642 - Pinheiros, São Paulo",
    capacityMax: 6,
    occasions: ["Encontro", "Aniversário", "Família"],
    vibes: ["Intimista", "Luz baixa", "Aconchegante"],
    dietary: ["Vegetariano", "Sem Glúten"],
    amenities: ["Área externa", "Acessível", "Carta de vinhos", "Ar-condicionado"],
    stamps: { current: 3, total: 5, reward: "Tiramisù artesanal grátis no 5º selo" },
    coords: { x: 28, y: 36 },
    image: "https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=900&q=80",
    benefit: {
      category: "2por1",
      title: "Leve 2, pague 1 em massas artesanais",
      subtitle: "Na compra de 1 prato principal, o segundo de igual ou menor valor é cortesia no salão.",
      validDays: ["seg", "ter", "qua", "qui", "sex"],
      badgeText: "Leve 2, pague 1"
    },
    reviews: [
      { user: "Camila M.", rating: 5, comment: "Luz super intimista, perfeito para jantar a dois. O desconto 2 por 1 funcionou sem burocracia!" },
      { user: "Rafael S.", rating: 5, comment: "Massa fresca impecável e atendimento muito atencioso." }
    ]
  },
  {
    id: "quintal-espeto",
    name: "Quintal do Espeto & Chopp",
    neighborhood: "Vila Madalena",
    distanceKm: 1.2,
    cuisine: "Bar & Petiscos",
    priceTier: "$$",
    avgPrice: "R$ 65/pessoa",
    rating: 4.7,
    reviewCount: 689,
    hours: "Seg a Dom • 16:00 às 01:00",
    address: "Rua Aspicuelta, 410 - Vila Madalena, São Paulo",
    capacityMax: 20,
    occasions: ["Happy Hour", "Aniversário", "Amigos"],
    vibes: ["Agitado", "Ao ar livre", "Música ao vivo"],
    dietary: ["Vegetariano", "Sem álcool"],
    amenities: ["Mesas grandes", "Área externa", "Música ao vivo", "Pet friendly"],
    stamps: { current: 2, total: 4, reward: "Porção de dadinho de tapioca grátis" },
    coords: { x: 64, y: 28 },
    image: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=900&q=80",
    benefit: {
      category: "bebida",
      title: "2 Drinks ou Chopps Grátis para a mesa",
      subtitle: "Válido para mesas a partir de 4 pessoas que reservarem pelo Comer Fora.",
      validDays: ["seg", "ter", "qua", "qui", "sex", "sab"],
      badgeText: "Bebida Grátis"
    },
    reviews: [
      { user: "Lucas T.", rating: 5, comment: "Fomos em 12 pessoas da firma e coube todo mundo super bem na área aberta." },
      { user: "Beatriz L.", rating: 4, comment: "Ótimos drinks sem álcool também para quem não bebe!" }
    ]
  },
  {
    id: "izakaya-kuroki",
    name: "Izakaya Kuroki",
    neighborhood: "Pinheiros",
    distanceKm: 0.5,
    cuisine: "Japonesa Contemporânea",
    priceTier: "$$$",
    avgPrice: "R$ 110/pessoa",
    rating: 4.9,
    reviewCount: 530,
    hours: "Ter a Sáb • 18:30 às 00:00",
    address: "Rua Mourato Coelho, 815 - Pinheiros, São Paulo",
    capacityMax: 8,
    occasions: ["Encontro", "Happy Hour", "Amigos"],
    vibes: ["Intimista", "Moderno", "Descolado"],
    dietary: ["Vegetariano", "Sem Glúten", "Sem álcool"],
    amenities: ["Balcão do chef", "Drinks autorais", "Ar-condicionado"],
    stamps: { current: 4, total: 5, reward: "Combinado 12 peças cortesia" },
    coords: { x: 42, y: 54 },
    image: "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=900&q=80",
    benefit: {
      category: "entrada",
      title: "Entrada Grátis: Guioza ou Edamame Trufado",
      subtitle: "Apresente o cupom ao sentar no salão e ganhe uma entrada por casal.",
      validDays: ["ter", "qua", "qui", "sex", "sab"],
      badgeText: "Entrada Grátis"
    },
    reviews: [
      { user: "Mariana K.", rating: 5, comment: "Guioza maravilhoso e ambiente super reservado para conversar." }
    ]
  },
  {
    id: "verde-oliva-bistro",
    name: "Verde Oliva Bistrô",
    neighborhood: "Itaim Bibi",
    distanceKm: 1.9,
    cuisine: "Saudável & Mediterrânea",
    priceTier: "$$",
    avgPrice: "R$ 78/pessoa",
    rating: 4.8,
    reviewCount: 318,
    hours: "Seg a Dom • 11:30 às 22:30",
    address: "Rua Joaquim Floriano, 512 - Itaim Bibi, São Paulo",
    capacityMax: 12,
    occasions: ["Família", "Encontro", "Almoço"],
    vibes: ["Ao ar livre", "Tranquilo", "Iluminado"],
    dietary: ["Vegetariano", "Vegano", "Sem Glúten", "Sem Lactose", "Sem álcool"],
    amenities: ["Menu 100% inclusivo", "Área externa", "Acessível", "Estacionamento"],
    stamps: { current: 1, total: 4, reward: "Sobremesa fit ou suco prensado grátis" },
    coords: { x: 72, y: 66 },
    image: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=900&q=80",
    benefit: {
      category: "selos",
      title: "Selos em Dobro + 20% OFF no almoço",
      subtitle: "Cada visita vale 2 selos na sua cartela Comer Fora.",
      validDays: ["seg", "ter", "qua", "qui", "sex", "sab", "dom"],
      badgeText: "Junte Selos"
    },
    reviews: [
      { user: "Fernanda P.", rating: 5, comment: "Melhor lugar para ir em grupo quando tem gente vegana e celíaca!" }
    ]
  },
  {
    id: "burger-lab-social",
    name: "Burger Lab & Rooftop",
    neighborhood: "Paulista",
    distanceKm: 2.4,
    cuisine: "Hamburgueria Artesanal",
    priceTier: "$",
    avgPrice: "R$ 52/pessoa",
    rating: 4.6,
    reviewCount: 890,
    hours: "Seg a Dom • 12:00 às 23:30",
    address: "Alameda Santos, 1180 - Jardins, São Paulo",
    capacityMax: 16,
    occasions: ["Happy Hour", "Amigos", "Aniversário"],
    vibes: ["Agitado", "Ao ar livre", "Descontraído"],
    dietary: ["Vegetariano", "Sem álcool"],
    amenities: ["Rooftop", "Mesas grandes", "Jogos de mesa", "Pet friendly"],
    stamps: { current: 2, total: 5, reward: "Smash Burger clássico grátis" },
    coords: { x: 24, y: 70 },
    image: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=900&q=80",
    benefit: {
      category: "2por1",
      title: "2 por 1 em Smash Burgers selecionados",
      subtitle: "Peça um burger artesanal no salão e ganhe outro igual.",
      validDays: ["seg", "ter", "qua", "qui", "dom"],
      badgeText: "Leve 2, pague 1"
    },
    reviews: [
      { user: "Pedro H.", rating: 5, comment: "Preço ótimo e vista incrível no rooftop!" }
    ]
  },
  {
    id: "casa-madalena-brunch",
    name: "Casa Madalena Jardim",
    neighborhood: "Vila Madalena",
    distanceKm: 1.4,
    cuisine: "Brunch & Cafeteria",
    priceTier: "$$",
    avgPrice: "R$ 68/pessoa",
    rating: 4.8,
    reviewCount: 475,
    hours: "Ter a Dom • 09:00 às 19:00",
    address: "Rua Harmonia, 320 - Vila Madalena, São Paulo",
    capacityMax: 10,
    occasions: ["Família", "Encontro", "Aniversário"],
    vibes: ["Ao ar livre", "Aconchegante", "Tranquilo"],
    dietary: ["Vegetariano", "Vegano", "Sem Glúten", "Sem Lactose", "Sem álcool"],
    amenities: ["Jardim arborizado", "Pet friendly", "Cadeirão infantil", "Wi-Fi"],
    stamps: { current: 3, total: 4, reward: "Bolo do dia + Cappuccino cortesia" },
    coords: { x: 52, y: 40 },
    image: "https://images.unsplash.com/photo-1533089860892-a7c6f0a88666?auto=format&fit=crop&w=900&q=80",
    benefit: {
      category: "entrada",
      title: "Entrada ou Sobremesa Grátis no Brunch",
      subtitle: "Ganhe uma porção de pão de queijo artesanal ou waffle.",
      validDays: ["ter", "qua", "qui", "sex", "sab", "dom"],
      badgeText: "Entrada Grátis"
    },
    reviews: [
      { user: "Juliana R.", rating: 5, comment: "Jardim lindo, super agradável para ir com a família no fim de semana." }
    ]
  }
];
