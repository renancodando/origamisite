export const services = [
    {
        id: 'troca-de-tela',
        icon: 'screen',
        name: 'Troca de Tela',
        description: 'Problemas de imagem, toque ou vidro.',
        symptoms: 'Vidro trincado, manchas na imagem, toque instável ou tela apagada.',
        details: 'Análise da tela e dos componentes associados para indicar o serviço adequado.',
    },
    {
        id: 'troca-de-bateria',
        icon: 'battery',
        name: 'Troca de Bateria',
        description: 'Avaliação de autonomia e problemas de carga.',
        symptoms: 'A carga dura pouco, o aparelho desliga sozinho ou a porcentagem oscila.',
        details:
            'Avaliação da bateria e do sistema de alimentação antes de indicar a substituição.',
    },
    {
        id: 'reparo-de-placa',
        icon: 'chip',
        name: 'Reparo de Placa',
        description: 'Reparos avançados em placa e falhas eletrônicas.',
        symptoms: 'Aparelho que não liga, reinícios recorrentes ou falhas intermitentes.',
        details:
            'Diagnóstico de placa e avaliação de reparos em componentes como PMIC, FPC e CPU, conforme o modelo.',
    },
    {
        id: 'conectores',
        icon: 'connector',
        name: 'Conectores',
        description: 'Falhas de carregamento e conexão.',
        symptoms: 'O cabo fica solto, só carrega em certa posição ou a conexão é interrompida.',
        details: 'Inspeção da porta de conexão e do circuito de carga para orientar o atendimento.',
    },
    {
        id: 'outros-servicos',
        icon: 'layers',
        name: 'Oxidação e líquidos',
        description: 'Avaliação de aparelhos molhados ou oxidados.',
        symptoms:
            'Contato com líquidos, umidade, corrosão ou falhas após molhar o aparelho.',
        details: 'Desligue o aparelho e procure uma avaliação técnica. A possibilidade de recuperação depende dos danos.',
    },
];
