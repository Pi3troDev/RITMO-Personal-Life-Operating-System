package br.com.pietroalves.dev.ritmo.insight.model;

/** O resultado de uma regra: um padrão para mostrar ou o que ainda falta registrar. */
public sealed interface Insight permits Pattern, Pending {}
