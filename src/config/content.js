export const content = {
    services: {
        title: 'Serviços',
        summary: 'Tudo o que seu dispositivo precisa, em um só lugar.',
    },
    process: {
        title: 'Nosso Processo',
        summary: 'Transparência em cada etapa.',
    },
    about: {
        title: 'Sobre Nós',
        summary: 'Tecnologia, experiência e compromisso com você.',
        description:
            'A proposta da RNCWEB é ajudar você a entender o que seu aparelho precisa e decidir com clareza sobre os próximos passos.',
        benefits: [
            {
                icon: 'bolt',
                title: 'Reparo',
                description:
                    'O prazo é combinado de acordo com a análise e a disponibilidade das peças.',
            },
            {
                icon: 'shield',
                title: 'Garantia',
                description: 'Consulte as condições aplicáveis antes de aprovar o orçamento.',
            },
            {
                icon: 'diamond',
                title: 'Peças',
                description: 'As opções de componentes são apresentadas de acordo com o aparelho.',
            },
            {
                icon: 'headset',
                title: 'Atendimento',
                description: 'Tire dúvidas e explique o que está acontecendo com seu dispositivo.',
            },
        ],
    },
    contact: {
        title: 'Contato',
        summary: 'Fale conosco e solicite seu orçamento.',
    },
};

export const processSteps = [
    {
        id: 'diagnostico',
        icon: 'diagnosis',
        title: 'Diagnóstico',
        description: 'Análise do aparelho e identificação inicial de possíveis causas do problema.',
    },
    {
        id: 'orcamento',
        icon: 'document',
        title: 'Orçamento',
        description: 'Você recebe o valor e as condições para aprovar antes do início do serviço.',
    },
    {
        id: 'reparo',
        icon: 'tools',
        title: 'Reparo',
        description: 'O reparo é realizado conforme o orçamento que você aprovou.',
    },
    {
        id: 'testes',
        icon: 'shield',
        title: 'Testes',
        description: 'As funções relacionadas ao reparo são conferidas antes da devolução.',
    },
    {
        id: 'entrega',
        icon: 'box',
        title: 'Entrega',
        description: 'Você recebe o aparelho e as orientações pertinentes ao atendimento.',
    },
];
