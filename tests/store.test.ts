import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useAppStore } from '../src/stores/useAppStore';
import { parseSupabaseRedirectOrToken } from '../src/utils/supabaseLinkParser';

describe('Chanakya Research Commons State Store', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('starts unauthenticated when no session token is stored', () => {
    const { result } = renderHook(() => useAppStore());
    expect(result.current.currentUser).toBeNull();
  });

  it('sets authenticated user session and logs out cleanly', async () => {
    const { result } = renderHook(() => useAppStore());

    act(() => {
      result.current.setAuthSession(
        {
          id: 'usr-faculty-001',
          name: 'Prof. H. S. Subramanya',
          email: 'h.subramanya@chanakyauniversity.edu.in',
          role: 'faculty',
          department: 'Biosciences',
          designation: 'Pro Vice-Chancellor & Dean',
        },
        'jwt-test-token-123'
      );
    });

    expect(result.current.currentUser?.role).toBe('faculty');
    expect(result.current.currentUser?.name).toBe('Prof. H. S. Subramanya');
    expect(localStorage.getItem('crc_auth_token')).toBe('jwt-test-token-123');

    await act(async () => {
      await result.current.logout();
    });
    expect(result.current.currentUser).toBeNull();
    expect(localStorage.getItem('crc_auth_token')).toBeNull();
  });

  it('toggles paper save status and persists savedByCount', () => {
    const { result } = renderHook(() => useAppStore());
    const paperId = result.current.papers[0].id;
    const initialSaved = !!result.current.papers[0].isSaved;
    const initialCount = result.current.papers[0].savedByCount;

    act(() => {
      result.current.toggleSavePaper(paperId);
    });
    const updatedPaper = result.current.papers.find(p => p.id === paperId);
    expect(!!updatedPaper?.isSaved).toBe(!initialSaved);

    act(() => {
      result.current.toggleSavePaper(paperId);
    });
    const restoredPaper = result.current.papers.find(p => p.id === paperId);
    expect(!!restoredPaper?.isSaved).toBe(initialSaved);
    expect(restoredPaper?.savedByCount).toBe(initialCount);
  });

  it('adds and upvotes community posts for authenticated user', () => {
    const { result } = renderHook(() => useAppStore());
    act(() => {
      result.current.setAuthSession({
        id: 'usr-student-001',
        name: 'Ananya Deshpande',
        email: 'ananya@chanakyauniversity.edu.in',
        role: 'student',
        department: 'Computer Science & Engineering',
      });
    });

    const initialPostCount = result.current.posts.length;
    let newPost: any;
    act(() => {
      newPost = result.current.addPost({
        title: 'Testing GNN message passing on STITCH datasets',
        content: 'Here is a sample methodology note regarding convergence stability.',
        tags: ['GraphNeuralNetworks', 'Benchmarking'],
      });
    });

    expect(newPost).toBeDefined();
    expect(result.current.posts.length).toBe(initialPostCount + 1);

    const postId = newPost!.id;
    const initialVotes = newPost!.upvotes;
    act(() => {
      result.current.toggleUpvotePost(postId);
    });
    const post = result.current.posts.find(p => p.id === postId);
    expect(post?.upvotes).toBe(initialVotes - 1);
  });

  it('creates and manages research collections', () => {
    const { result } = renderHook(() => useAppStore());
    const initialColCount = result.current.collections.length;

    let newCol: any;
    act(() => {
      newCol = result.current.createCollection(
        'Quantum Kernel Ridge Regression',
        'Literature for variational quantum algorithms',
        true
      );
    });

    expect(newCol).toBeDefined();
    expect(result.current.collections.length).toBe(initialColCount + 1);

    const samplePaperId = result.current.papers[0].id;
    act(() => {
      result.current.addPaperToCollection(newCol.id, samplePaperId);
    });
    expect(result.current.collections.find(c => c.id === newCol.id)?.paperIds).toContain(samplePaperId);

    act(() => {
      result.current.deleteCollection(newCol.id);
    });
    expect(result.current.collections.length).toBe(initialColCount);
  });

  it('handles AI Research Assistant message exchanges with ground citations', () => {
    const { result } = renderHook(() => useAppStore());
    const activeConv = result.current.conversations.find(c => c.id === result.current.activeConversationId);
    const initialMsgCount = activeConv?.messages.length || 0;

    act(() => {
      result.current.sendAssistantMessage('Explain structural helicase and DNA repair mechanisms.');
    });
    const updatedConv = result.current.conversations.find(c => c.id === result.current.activeConversationId);

    expect(updatedConv?.messages.length).toBe(initialMsgCount + 2);
    const lastMsg = updatedConv?.messages[updatedConv.messages.length - 1];
    expect(lastMsg?.sender).toBe('assistant');
    expect(lastMsg?.citations?.length).toBeGreaterThan(0);

    act(() => {
      result.current.sendAssistantMessage('hi');
    });
    const afterHi = result.current.conversations.find(c => c.id === result.current.activeConversationId);
    const hiReply = afterHi?.messages[afterHi.messages.length - 1];
    expect(hiReply?.sender).toBe('assistant');
    expect(hiReply?.citations?.length || 0).toBe(0);
  });

  it('parses failed localhost Supabase redirects and verify links for recovery', () => {
    const failedLocal = parseSupabaseRedirectOrToken(
      'http://localhost:3000/#access_token=eyJhbGciOiJIUzI1NiJ9.abc.def&expires_in=3600&type=magiclink'
    );
    expect(failedLocal.accessToken).toBe('eyJhbGciOiJIUzI1NiJ9.abc.def');
    expect(failedLocal.tokenType).toBe('magiclink');

    const verifyLink = parseSupabaseRedirectOrToken(
      'https://ztiuyqbubyppucavbsba.supabase.co/auth/v1/verify?token=pkce_hash_987&type=signup'
    );
    expect(verifyLink.tokenHash).toBe('pkce_hash_987');
    expect(verifyLink.tokenType).toBe('signup');

    const errorRedirect = parseSupabaseRedirectOrToken(
      'https://chanakya.vercel.app/auth/callback#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired'
    );
    expect(errorRedirect.errorDescription).toBe('Email link is invalid or has expired');
  });

  it('tracks post shares and deletes comments and replies cleanly', () => {
    const { result } = renderHook(() => useAppStore());
    const targetPost = result.current.posts[0];
    const postId = targetPost.id;
    const initialShares = targetPost.shares || 0;

    act(() => {
      result.current.sharePost(postId);
    });
    expect(result.current.posts.find(p => p.id === postId)?.shares).toBe(initialShares + 1);

    act(() => {
      result.current.addComment(postId, 'Temporary peer review note');
    });
    const afterAdd = result.current.posts.find(p => p.id === postId);
    const addedComm = afterAdd?.comments.find(c => c.content === 'Temporary peer review note');
    expect(addedComm).toBeDefined();

    act(() => {
      result.current.deleteComment(postId, addedComm!.id);
    });
    const afterDelete = result.current.posts.find(p => p.id === postId);
    expect(afterDelete?.comments.find(c => c.id === addedComm!.id)).toBeUndefined();
  });

  it('syncs search result papers and toggles saved state for newly discovered papers', () => {
    const { result } = renderHook(() => useAppStore());
    const externalPaper = {
      id: 'paper-search-ext-999',
      title: 'Sub-millisecond Distributed Vector Index over R2 Parquet',
      abstract: 'Evaluates hybrid BM25 + dense scoring.',
      authors: ['Dr. Arjun Rao'],
      school: 'School of Engineering' as const,
      department: 'Computer Science & Engineering',
      publicationYear: 2026,
      source: 'arXiv' as const,
      sources: ['arXiv' as const],
      citationCount: 12,
      savedByCount: 3,
      isSaved: false,
      primaryTopic: 'Information Retrieval',
      keywords: ['Vector Search', 'Parquet'],
      addedDate: '2026-11-27',
      journalOrConference: 'arXiv Preprint',
    };

    act(() => {
      result.current.syncPapers([externalPaper]);
    });
    expect(result.current.papers.find(p => p.id === externalPaper.id)).toBeDefined();

    act(() => {
      result.current.toggleSavePaper(externalPaper.id);
    });
    const saved = result.current.papers.find(p => p.id === externalPaper.id);
    expect(saved?.isSaved).toBe(true);
    expect(saved?.savedByCount).toBe(4);
  });
});
