import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import TarefaItem from './tarefaitem'

describe('TarefaItem', () => {
  it('renders the task text and priority', () => {
    render(
      <TarefaItem texto="Revisar relatório" prioridade="alta" onDeletar={vi.fn()} />,
    )

    expect(screen.getByText('Revisar relatório')).toBeInTheDocument()
    expect(screen.getByText('alta')).toBeInTheDocument()
  })

  it('uses medium priority when none is provided', () => {
    render(<TarefaItem texto="Tarefa sem prioridade" onDeletar={vi.fn()} />)

    expect(screen.getByText('media')).toBeInTheDocument()
  })

  it('does not show move arrows outside Kanban mode', () => {
    render(
      <TarefaItem
        texto="Tarefa simples"
        onDeletar={vi.fn()}
        colunaAnterior="afazer"
        colunaProxima="andamento"
      />,
    )

    expect(screen.queryByTitle('Mover para coluna anterior')).not.toBeInTheDocument()
    expect(screen.queryByTitle('Mover para próxima coluna')).not.toBeInTheDocument()
  })

  it('shows only the available next-column arrow in the first column', async () => {
    const user = userEvent.setup()
    const onMover = vi.fn()
    render(
      <TarefaItem
        texto="Tarefa Kanban"
        onDeletar={vi.fn()}
        onMover={onMover}
        colunaAnterior={null}
        colunaProxima="andamento"
      />,
    )

    expect(screen.queryByTitle('Mover para coluna anterior')).not.toBeInTheDocument()
    await user.click(screen.getByTitle('Mover para próxima coluna'))
    expect(onMover).toHaveBeenCalledWith('andamento')
  })

  it('calls delete and edit handlers on click and edit handler on double click', async () => {
    const user = userEvent.setup()
    const onDeletar = vi.fn()
    const onEditar = vi.fn()
    render(
      <TarefaItem
        texto="Editar tarefa"
        onDeletar={onDeletar}
        onEditar={onEditar}
      />,
    )

    await user.click(screen.getByText('X'))
    await user.click(screen.getByTitle('Editar tarefa'))
    await user.dblClick(screen.getByText('Editar tarefa'))

    expect(onDeletar).toHaveBeenCalledOnce()
    expect(onEditar).toHaveBeenCalledTimes(2)
  })
})
