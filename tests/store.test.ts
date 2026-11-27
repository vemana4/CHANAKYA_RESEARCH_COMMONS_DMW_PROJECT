import { describe, it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useAppStore } from '../src/stores/useAppStore';

describe('Chanakya Research Commons State Store', () => {
  it('initializes with default demo accounts and 4 roles', () => {
    const { result } = renderHook(() => useAppStore());
    expect(result.current.currentUser).toBeDefined();
    expect(['student', 'faculty', 'researcher', 'admin']).toContain(result.current.currentUser?.role);
  });

  it('switches roles smoothly between student, faculty, researcher, admin', () => {
    const { result } = renderHook(() => useAppStore());

    act(() => {
      result.current.setCurrentUser('faculty');
    });
    expect(result.current.currentUser?.role).toBe('faculty');
    expect(result.current.currentUser?.name).toBe('Prof. H. S. Subramanya');

    act(() => {
      result.current.setCurrentUser('researcher');
    });
    expect(result.current.currentUser?.role).toBe('researcher');
    expect(result.current.currentUser?.name).toBe('Dr. Krishna Kurthkoti');

    act(() => {
      result.current.setCurrentUser('admin');
    });
    expect(result.current.currentUser?.role).toBe('admin');
    expect(result.current.currentUser?.name).toBe('Dr. Sushant T. Joshi');

    act(() => {
      result.current.setCurrentUser('student');
    });
    expect(result.current.currentUser?.role).toBe('student');
    expect(result.current.currentUser?.name).toBe('Ananya Deshpande');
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

    // Toggle back
    act(() => {
      result.current.toggleSavePaper(paperId);
    });
    const restoredPaper = result.current.papers.find(p => p.id === paperId);
    expect(!!restoredPaper?.isSaved).toBe(initialSaved);
    expect(restoredPaper?.savedByCount).toBe(initialCount);
  });

  it('adds and upvotes community posts', () => {
    const { result } = renderHook(() => useAppStore());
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

    // Test upvote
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

    // Add paper to collection
    const samplePaperId = result.current.papers[0].id;
    act(() => {
      result.current.addPaperToCollection(newCol.id, samplePaperId);
    });
    expect(result.current.collections.find(c => c.id === newCol.id)?.paperIds).toContain(samplePaperId);

    // Delete collection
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
      result.current.sendAssistantMessage('Explain drug repurposing models at Chanakya University.');
    });
    const updatedConv = result.current.conversations.find(c => c.id === result.current.activeConversationId);
    
    // User message + Assistant message added
    expect(updatedConv?.messages.length).toBe(initialMsgCount + 2);
    const lastMsg = updatedConv?.messages[updatedConv.messages.length - 1];
    expect(lastMsg?.sender).toBe('assistant');
    expect(lastMsg?.citations?.length).toBeGreaterThan(0);
  });
});
