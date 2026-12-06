export const features = {
    loja: true,
    avaliacoes: true,
    faq: true,
    diagnostico: true,
};

const chapters = [
    { id: 'inicio', label: 'Início', subchapters: [] },
    { id: 'servicos', label: 'Serviços', subchapters: ['pre-diagnostico'] },
    { id: 'processo', label: 'Processo', subchapters: [] },
    { id: 'loja', label: 'Loja', subchapters: ['catalogo', 'acessorios'] },
    { id: 'sobre', label: 'Sobre', subchapters: ['diferenciais'] },
    { id: 'avaliacoes', label: 'Avaliações', subchapters: ['faq'] },
    { id: 'contato', label: 'Contato', subchapters: [] },
    { id: 'transformacao', label: 'Transformação', subchapters: [] },
];

export function getChapters(flags = features) {
    return chapters
        .filter(({ id }) => flags[id] !== false || (id === 'avaliacoes' && flags.faq))
        .map(({ id, label, subchapters }) => ({
            id,
            label:
                id === 'avaliacoes' && flags.avaliacoes === false ? 'Perguntas frequentes' : label,
            subchapters: subchapters.filter(
                (subchapter) =>
                    (subchapter !== 'pre-diagnostico' || flags.diagnostico !== false) &&
                    (subchapter !== 'faq' || flags.faq !== false),
            ),
        }));
}
