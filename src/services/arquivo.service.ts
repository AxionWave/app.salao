import type { AxiosResponse } from 'axios';
import { httpClient } from '@core/services';
import { API_CONFIG } from '@core/config';

const resourceUrl = '/api/arquivos';

export interface Arquivo {
    token: string;
    nomeOriginal: string;
    contentType: string;
    tamanhoBytes: number;
    publico: boolean;
    urlPublica?: string | null;
}

/** Tipos que o AW.Arquivos aceita como imagem pública (SVG fica de fora: pode ter script). */
export const TIPOS_IMAGEM_PUBLICA = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
export const MAX_BYTES_IMAGEM_PUBLICA = 2 * 1024 * 1024;
export const MAX_BYTES_ORIGINAL = 15 * 1024 * 1024;

const enviarImagemPublica = async (
    arquivo: File,
    origem: { moduloOrigem?: string; referenciaExterna?: string; descricao?: string } = {},
): Promise<Arquivo> => {
    const form = new FormData();
    form.append('file', arquivo);
    form.append('publico', 'true');
    form.append('sistemaOrigem', 'LYRA');
    if (origem.moduloOrigem) form.append('moduloOrigem', origem.moduloOrigem);
    if (origem.referenciaExterna) form.append('referenciaExterna', origem.referenciaExterna);
    if (origem.descricao) form.append('descricao', origem.descricao);
    const response: AxiosResponse<Arquivo> = await httpClient.post(resourceUrl, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
};

const urlPublica = (token: string): string =>
    `${API_CONFIG.gateway}${resourceUrl}/publico/${encodeURIComponent(token)}`;

export const arquivoService = {
    enviarImagemPublica,
    urlPublica,
};
