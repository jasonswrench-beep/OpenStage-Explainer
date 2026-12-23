"""Inference only for the fixed single-group English Kokoro 82M encoder.

A single unpadded phoneme sequence goes through the same shared ALBERT layer
twelve times. Use PyTorch directly so a desktop read does not load a training
framework, distributed runtimes or model discovery. No new model weights.
"""
import math
from types import SimpleNamespace

import torch
from torch import nn
from torch.nn.functional import scaled_dot_product_attention


def AlbertConfig(**settings):
    config = SimpleNamespace(**settings)
    if (config.hidden_size, config.num_attention_heads, config.intermediate_size,
        config.max_position_embeddings, config.num_hidden_layers) != (768, 12, 2048, 512, 12):
        raise ValueError("This inference path expects Kokoro v1.0")
    return config


def _block(**parts):
    parent = nn.Module()
    for name, value in parts.items():
        parent.add_module(name, value)
    return parent


class AlbertModel(nn.Module):
    def __init__(self, config):
        super().__init__()
        self.config = config
        h, e, f = config.hidden_size, 128, config.intermediate_size
        self.embeddings = _block(
            word_embeddings=nn.Embedding(config.vocab_size, e, padding_idx=0),
            position_embeddings=nn.Embedding(config.max_position_embeddings, e),
            token_type_embeddings=nn.Embedding(2, e),
            LayerNorm=nn.LayerNorm(e, eps=1e-12),
        )
        layer = _block(
            attention=_block(
                query=nn.Linear(h, h), key=nn.Linear(h, h), value=nn.Linear(h, h),
                dense=nn.Linear(h, h), LayerNorm=nn.LayerNorm(h, eps=1e-12),
            ),
            ffn=nn.Linear(h, f), ffn_output=nn.Linear(f, h),
            full_layer_layer_norm=nn.LayerNorm(h, eps=1e-12),
        )
        group = _block(albert_layers=nn.ModuleList([layer]))
        self.encoder = _block(embedding_hidden_mapping_in=nn.Linear(e, h),
                              albert_layer_groups=nn.ModuleList([group]))
        self.pooler = nn.Linear(h, h)

    @property
    def device(self):
        return self.embeddings.word_embeddings.weight.device

    def forward(self, tokens, attention_mask):
        if self.training or tokens.shape[0] != 1 or not attention_mask.all():
            raise ValueError("Expected one unpadded phoneme sequence")
        e = self.embeddings
        positions = torch.arange(tokens.shape[1], device=tokens.device).unsqueeze(0)
        x = e.word_embeddings(tokens) + e.token_type_embeddings(torch.zeros_like(tokens))
        x = e.LayerNorm(x + e.position_embeddings(positions))
        x = self.encoder.embedding_hidden_mapping_in(x)
        layer = self.encoder.albert_layer_groups[0].albert_layers[0]
        a = layer.attention
        shape = (*tokens.shape, self.config.num_attention_heads, -1)
        for _ in range(self.config.num_hidden_layers):
            q, k, v = (linear(x).reshape(shape).transpose(1, 2)
                       for linear in (a.query, a.key, a.value))
            att = scaled_dot_product_attention(q, k, v).transpose(1, 2).reshape_as(x)
            residual = a.LayerNorm(x + a.dense(att))
            y = layer.ffn(residual)
            y = .5 * y * (1 + torch.tanh(math.sqrt(2 / math.pi) * (y + .044715 * y.pow(3))))
            x = layer.full_layer_layer_norm(residual + layer.ffn_output(y))
        return SimpleNamespace(last_hidden_state=x)
