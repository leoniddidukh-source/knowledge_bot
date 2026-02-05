"""
Text-to-SQL Agent Package.

This package provides an intelligent agent that converts natural language
queries to SQL and executes them on BigQuery.
"""

from .agent import root_agent

__all__ = ["root_agent"]
