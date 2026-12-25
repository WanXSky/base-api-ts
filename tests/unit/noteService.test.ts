import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NoteService } from '../../src/services/noteService';

describe('NoteService.create', () => {
  const mockPrisma = {
    note: {
      findFirst: vi.fn(),
      create: vi.fn(),
    },
    user: {
      findUnique: vi.fn(),
    },
  };

  const noteService = new NoteService(mockPrisma as any);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('creates a note when slug is available', async () => {
    mockPrisma.note.findFirst.mockResolvedValue(null);

    const mockNote = {
      id: 1,
      title: 'Hello World',
      slug: 'hello-world',
      content: 'testing content',
      authorId: 1,
      isPublic: false
    };

    mockPrisma.note.create.mockResolvedValue(mockNote);

    const result = await noteService.create(
      'Hello World',
      'testing content',
      1,
      false
    );

    expect(mockPrisma.note.findFirst).toHaveBeenCalledWith({
      where: {
        slug: 'hello-world',
        authorId: 1
      }
    });

    expect(mockPrisma.note.create).toHaveBeenCalled();

    expect(result).toEqual(mockNote);

  });

  it('generate a new slug when slug already exists', async () => {
    mockPrisma.note.findFirst
    .mockResolvedValueOnce({
      id: 1,
      slug: 'hello-world'
    })
    .mockResolvedValueOnce(null);

    const mockNote = {
      id: 2,
      title: 'Hello World',
      slug: 'hello-world-1',
      content: 'testing content',
      authorId: 1,
      isPublic: false,
    };

    mockPrisma.note.create.mockResolvedValue(mockNote);

    const result = await noteService.create(
      'Hello World',
      'testing content',
      1,
      false
    );

    expect(mockPrisma.note.findFirst).toHaveBeenCalledTimes(2);

    expect(mockPrisma.note.create).toHaveBeenCalledWith({
      data: {
        title: 'Hello World',
        content: 'testing content',
        slug: 'hello-world-1',
        isPublic: false,
        author: {
          connect: {
            id: 1,
          },
        },
      },
    });

    expect(result.slug).toBe('hello-world-1');

  });

  it('generates another slug when first suffix already taken', async() => {
    mockPrisma.note.findFirst
    .mockResolvedValueOnce({ id: 1 })
    .mockResolvedValueOnce({ id: 2 })
    .mockResolvedValueOnce(null);

    mockPrisma.note.create.mockResolvedValue({
      slug: 'hello-world-2',
    });

    const result = await noteService.create('Hello World', 'testing', 1, false);

    expect(mockPrisma.note.findFirst).toHaveBeenCalledTimes(3);
    expect(result.slug).toBe('hello-world-2');
  });

  it('throws error when database create fail', async () => {
    mockPrisma.note.findFirst.mockResolvedValue(null);

    const dbError = new Error('Database connection failed!');

    mockPrisma.note.create.mockRejectedValue(dbError);

    await expect(
      noteService.create(
        'Hello World',
        'testing',
        1,
        false
      )
    ).rejects.toThrow('Database connection failed!');
  })
});

describe('NoteServive.getAll', () => {
  const mockPrisma = {
    note: {
      findMany: vi.fn(),
    },
    user: {
      findUnique: vi.fn(),
    },
  };

  const noteService = new NoteService(mockPrisma as any);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns all notes when viewer is the owner', async () => {
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 1,
      username: 'ibnu'
    });

    mockPrisma.note.findMany.mockResolvedValue([
      { title: 'Public Note', isPublic: true },
      { title: 'Private Note', isPublic: false },
    ]);

    const result = await noteService.getAll('ibnu', 1);

    expect(mockPrisma.note.findMany).toHaveBeenCalledWith({
      where: { authorId: 1 },
      select: {
        title: true,
        slug: true,
        isPublic: true,
        createdAt: true,
        updatedAt: true
      },
      orderBy: { createdAt: 'desc' },
    });

    expect(result).toHaveLength(2);
  });

  it('returns only public notes when viewer is not the owner', async () => {
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 1,
      username: 'ibnu',
    });

    mockPrisma.note.findMany.mockResolvedValue([
      { title: 'Public Note', isPublic: true },
    ]);

    const result = await noteService.getAll('ibnu', 2);

    expect(mockPrisma.note.findMany).toHaveBeenCalledWith({
      where: {
        authorId: 1,
        isPublic: true,
      },
      select: {
        title: true,
        slug: true,
        isPublic: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    expect(result).toHaveLength(1);
  });

  describe('NoteService.getByUserAndSlug', () => {
    const mockPrisma = {
      note: {
        findFirst: vi.fn(),
      },
      user: {
        findUnique: vi.fn(),
      },
    };

    const noteService = new NoteService(mockPrisma as any);

    beforeEach(() => {
      vi.clearAllMocks();
    });

    it('should return private note when viewer is the owner', async() => {
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 1,
        username: 'ibnu',
        name: 'Ibnu',
      });

      const mockPrivateNote = {
        title: 'Hello World',
        slug: 'hello-world',
        content: 'Testing Content',
        isPublic: false,
        createdAt: new Date('2026-12-25'),
        updatedAt: new Date('2026-12-25'),
        author: {
          username: 'ibnu',
          name: 'Ibnu',
        },
      };

      mockPrisma.note.findFirst.mockResolvedValue(mockPrivateNote);

      const result = await noteService.getByUserAndSlug('ibnu', 'hello-world', 1)

      expect(result).toEqual(mockPrivateNote);

      expect(mockPrisma.note.findFirst).toHaveBeenCalledWith({
        where: {
          slug: 'hello-world',
          author: { username: 'ibnu' },
        },
        select: {
          title: true,
          slug: true,
          content: true,
          createdAt: true,
          updatedAt: true,
          author: {
            select: {
              username: true,
              name: true,
            },
          },
        },
      });
    })

    it('should return public note when viewer is not owner', async() => {

      mockPrisma.user.findUnique.mockResolvedValue({
        id: 1,
        username: 'ibnu',
        name: 'Ibnu',
      });

      const mockPublicNote = {
        title: 'Hello World',
        slug: 'hello-world',
        content: 'Testing Content',
        isPublic: true,
        createdAt: new Date('2026-12-25'),
        updateAt: new Date('2026-12-25'),
        author: {
          username: 'ibnu',
          name: 'Ibnu',
        },
      };

      mockPrisma.note.findFirst.mockResolvedValue(mockPublicNote);

      const result = await noteService.getByUserAndSlug('ibnu', 'hello-world', 2);

      expect(result).toEqual(mockPublicNote);
      expect(mockPrisma.note.findFirst).toHaveBeenCalledWith({
        where: { slug: 'hello-world', isPublic: true, author: { username: 'ibnu'}, },
        select: {
          title: true,
          slug: true,
          content: true,
          createdAt: true,
          updatedAt: true,
          author: {
            select: {
              username: true,
              name: true,
            },
          },
        },
      });
    });
  });
});
