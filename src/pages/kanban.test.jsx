import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import Kanban from './kanban'

const { apiMock } = vi.hoisted(() => ({
  apiMock: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    interceptors: { request: { use: vi.fn() } },
  },
}))

vi.mock('axios', () => ({
  default: {
    create: vi.fn(() => apiMock),
    get: vi.fn(),
  },
}))

function renderKanban() {
  return render(
    <MemoryRouter>
      <Kanban />
    </MemoryRouter>,
  )
}

describe('Kanban', () => {
  beforeEach(() => {
    apiMock.get.mockReset().mockResolvedValue({ data: [] })
    apiMock.post.mockReset()
    apiMock.put.mockReset()
    apiMock.delete.mockReset()
  })

  it('shows loading while requesting tasks and renders the response', async () => {
    let resolveRequest
    apiMock.get.mockReturnValue(
      new Promise((resolve) => {
        resolveRequest = resolve
      }),
    )

    renderKanban()

    expect(screen.getByText('Carregando tarefas...')).toBeInTheDocument()
    resolveRequest({
      data: [
        {
          id: 1,
          texto: 'Preparar apresentação',
          prioridade: 'alta',
          coluna: 'afazer',
        },
      ],
    })

    expect(await screen.findByText('Preparar apresentação')).toBeInTheDocument()
    expect(apiMock.get).toHaveBeenCalledWith('/tarefas')
    expect(screen.getByText('alta')).toBeInTheDocument()
  })

  it('shows an error when the task request fails', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    apiMock.get.mockRejectedValue(new Error('Network error'))

    renderKanban()

    expect(
      await screen.findByText('Erro ao carregar tarefas. Verifique a conexão.'),
    ).toBeInTheDocument()
    errorSpy.mockRestore()
  })

  it('creates a task in the selected column', async () => {
    const user = userEvent.setup()
    apiMock.post.mockResolvedValue({
      data: {
        id: 2,
        texto: 'Publicar atualização',
        prioridade: 'alta',
        coluna: 'andamento',
      },
    })
    renderKanban()
    await screen.findByText('A Fazer')

    await user.click(screen.getByTitle('Nova tarefa Em Andamento'))
    await user.type(screen.getByPlaceholderText('Texto da tarefa'), 'Publicar atualização')
    await user.selectOptions(screen.getAllByRole('combobox')[1], 'alta')
    await user.click(screen.getByRole('button', { name: 'Salvar' }))

    await waitFor(() => {
      expect(apiMock.post).toHaveBeenCalledWith('/tarefas', expect.objectContaining({
        texto: 'Publicar atualização',
        prioridade: 'alta',
        coluna: 'andamento',
      }))
    })
    expect(await screen.findByText('Publicar atualização')).toBeInTheDocument()
    expect(screen.queryByText('Nova tarefa')).not.toBeInTheDocument()
  })

  it('keeps the modal open and displays the API error when creation fails', async () => {
    const user = userEvent.setup()
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    apiMock.post.mockRejectedValue({
      response: { status: 500, data: { erro: 'Texto inválido' } },
    })
    renderKanban()
    await screen.findByText('A Fazer')

    await user.click(screen.getByTitle('Nova tarefa A Fazer'))
    await user.type(screen.getByPlaceholderText('Texto da tarefa'), 'Tarefa inválida')
    await user.click(screen.getByRole('button', { name: 'Salvar' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Texto inválido')
    expect(screen.getByText('Nova tarefa')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Salvar' })).toBeEnabled()
    errorSpy.mockRestore()
  })

  it('updates a task using its id and current column', async () => {
    const user = userEvent.setup()
    const task = {
      id: 12,
      texto: 'Rascunho',
      prioridade: 'media',
      coluna: 'andamento',
    }
    apiMock.get.mockResolvedValue({ data: [task] })
    apiMock.put.mockResolvedValue({
      data: { ...task, texto: 'Rascunho revisado', prioridade: 'baixa' },
    })
    renderKanban()
    await screen.findByText('Rascunho')

    await user.click(screen.getByTitle('Editar tarefa'))
    const textInput = screen.getByPlaceholderText('Texto da tarefa')
    await user.clear(textInput)
    await user.type(textInput, 'Rascunho revisado')
    await user.selectOptions(screen.getAllByRole('combobox')[1], 'baixa')
    await user.click(screen.getByRole('button', { name: 'Salvar' }))

    await waitFor(() => {
      expect(apiMock.put).toHaveBeenCalledWith('/tarefas/12', expect.objectContaining({
        texto: 'Rascunho revisado',
        prioridade: 'baixa',
        coluna: 'andamento',
      }))
    })
    expect(await screen.findByText('Rascunho revisado')).toBeInTheDocument()
  })

  it('deletes a task after confirmation', async () => {
    const user = userEvent.setup()
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true)
    apiMock.get.mockResolvedValue({
      data: [{ id: 21, texto: 'Tarefa removível', coluna: 'afazer' }],
    })
    apiMock.delete.mockResolvedValue({})
    renderKanban()
    await screen.findByText('Tarefa removível')

    await user.click(screen.getByText('X'))

    await waitFor(() => {
      expect(apiMock.delete).toHaveBeenCalledWith('/tarefas/21')
    })
    await waitFor(() => {
      expect(screen.queryByText('Tarefa removível')).not.toBeInTheDocument()
    })
    expect(confirmSpy).toHaveBeenCalledOnce()
    confirmSpy.mockRestore()
  })

  it('sends the destination column when moving a task', async () => {
    const user = userEvent.setup()
    const task = {
      id: 30,
      texto: 'Tarefa em andamento',
      prioridade: 'alta',
      coluna: 'afazer',
    }
    apiMock.get.mockResolvedValue({ data: [task] })
    apiMock.put.mockResolvedValue({
      data: { ...task, coluna: 'andamento' },
    })
    renderKanban()
    await screen.findByText('Tarefa em andamento')

    await user.click(screen.getByTitle('Mover para próxima coluna'))

    await waitFor(() => {
      expect(apiMock.put).toHaveBeenCalledWith('/tarefas/30', expect.objectContaining({
        texto: task.texto,
        prioridade: task.prioridade,
        coluna: 'andamento',
      }))
    })
  })
})
