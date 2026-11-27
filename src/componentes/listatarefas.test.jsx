import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import ListaTarefas from './listatarefas'

const callbacks = () => ({
  onDeletar: vi.fn(),
  onConcluir: vi.fn(),
})

describe('ListaTarefas', () => {
  it('shows an empty-state message when there are no tasks', () => {
    render(<ListaTarefas tarefas={[]} {...callbacks()} />)

    expect(screen.getByText('Nenhuma tarefa aqui ainda.')).toBeInTheDocument()
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
  })

  it('renders each task and falls back to alternate location fields', () => {
    render(
      <ListaTarefas
        tarefas={[
          { id: 1, texto: 'Primeira tarefa', prioridade: 'alta', localidade: 'Recife' },
          { id: 2, texto: 'Segunda tarefa', CEP: '50000-000' },
        ]}
        {...callbacks()}
      />,
    )

    expect(screen.getAllByRole('listitem')).toHaveLength(2)
    expect(screen.getByText('Recife')).toBeInTheDocument()
    expect(screen.getByText('50000-000')).toBeInTheDocument()
    expect(screen.getByText('media')).toBeInTheDocument()
  })

  it('passes the selected task id to the delete handler', async () => {
    const user = userEvent.setup()
    const onDeletar = vi.fn()
    render(
      <ListaTarefas
        tarefas={[{ id: 42, texto: 'Remover tarefa' }]}
        onDeletar={onDeletar}
        onConcluir={vi.fn()}
      />,
    )

    await user.click(screen.getByText('X'))

    expect(onDeletar).toHaveBeenCalledWith(42)
  })

  it('passes the task id and destination when moving a task', async () => {
    const user = userEvent.setup()
    const onMover = vi.fn()
    render(
      <ListaTarefas
        tarefas={[{ id: 7, texto: 'Mover tarefa' }]}
        {...callbacks()}
        onMover={onMover}
        colunaAnterior="afazer"
        colunaProxima="concluido"
      />,
    )

    await user.click(screen.getByTitle('Mover para próxima coluna'))

    expect(onMover).toHaveBeenCalledWith(7, 'concluido')
  })

  it('passes the complete task to the edit handler', async () => {
    const user = userEvent.setup()
    const onEditar = vi.fn()
    const tarefa = { id: 9, texto: 'Atualizar tarefa', prioridade: 'baixa' }
    render(
      <ListaTarefas
        tarefas={[tarefa]}
        {...callbacks()}
        onEditar={onEditar}
      />,
    )

    await user.click(screen.getByTitle('Editar tarefa'))

    expect(onEditar).toHaveBeenCalledWith(tarefa)
  })
})
