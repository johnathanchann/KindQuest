import { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  FlatList,
  StyleSheet,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useAuth } from '@/lib/supabase/auth-context';
import { supabase } from '@/lib/supabase/client';
import { Colors } from '@/constants/colors';

type Message = {
  id: string;
  sender_id: string;
  content: string;
  type: 'text' | 'card_response' | 'system';
  created_at: string;
};

type CardState = {
  id: string;
  prompt: string;
  my_response: string | null;
  partner_response: string | null;
  revealed: boolean;
};

export default function ChatScreen() {
  const { matchId } = useLocalSearchParams<{ matchId: string }>();
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [currentCard, setCurrentCard] = useState<CardState | null>(null);
  const [cardsCompleted, setCardsCompleted] = useState(0);
  const [inputText, setInputText] = useState('');
  const [cardInput, setCardInput] = useState('');
  const flatListRef = useRef<FlatList>(null);

  const freeChatUnlocked = cardsCompleted >= 3;

  useEffect(() => {
    if (!matchId || !user) return;
    loadMessages();
    loadCurrentCard();

    // Subscribe to new messages
    const msgChannel = supabase
      .channel(`chat-${matchId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `chat_room_id=eq.${matchId}`,
        },
        (payload) => {
          setMessages((prev) => [...prev, payload.new as Message]);
        }
      )
      .subscribe();

    // Subscribe to card reveals via Broadcast
    const cardChannel = supabase
      .channel(`cards-${matchId}`)
      .on('broadcast', { event: 'card_reveal' }, (payload) => {
        // Partner submitted their response — check if both ready
        loadCurrentCard();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(msgChannel);
      supabase.removeChannel(cardChannel);
    };
  }, [matchId, user]);

  const loadMessages = async () => {
    const { data } = await supabase
      .from('messages')
      .select('*')
      .eq('chat_room_id', matchId)
      .order('created_at', { ascending: true });
    if (data) setMessages(data);
  };

  const loadCurrentCard = async () => {
    const { data: cards } = await supabase
      .from('conversation_cards')
      .select('*')
      .eq('chat_room_id', matchId)
      .order('order_index', { ascending: true });

    if (!cards) return;

    const completed = cards.filter((c: any) => c.revealed).length;
    setCardsCompleted(completed);

    const pending = cards.find((c: any) => !c.revealed);
    if (pending) {
      const isUser1 = pending.user1_id === user?.id;
      setCurrentCard({
        id: pending.id,
        prompt: pending.prompt,
        my_response: isUser1 ? pending.user1_response : pending.user2_response,
        partner_response: isUser1 ? pending.user2_response : pending.user1_response,
        revealed: pending.revealed,
      });
    } else {
      setCurrentCard(null);
    }
  };

  const submitCardResponse = async () => {
    if (!currentCard || !cardInput.trim() || !user) return;

    const { data: card } = await supabase
      .from('conversation_cards')
      .select('*')
      .eq('id', currentCard.id)
      .single();

    if (!card) return;

    const isUser1 = card.user1_id === user.id;
    const updateField = isUser1 ? 'user1_response' : 'user2_response';
    const partnerField = isUser1 ? 'user2_response' : 'user1_response';

    // Save my response
    await supabase
      .from('conversation_cards')
      .update({ [updateField]: cardInput.trim() })
      .eq('id', currentCard.id);

    // Notify partner via Broadcast
    supabase.channel(`cards-${matchId}`).send({
      type: 'broadcast',
      event: 'card_reveal',
      payload: { card_id: currentCard.id, user_id: user.id },
    });

    // Check if both have responded — reveal simultaneously
    if (card[partnerField]) {
      await supabase
        .from('conversation_cards')
        .update({ revealed: true, revealed_at: new Date().toISOString() })
        .eq('id', currentCard.id);
    }

    setCardInput('');
    loadCurrentCard();
  };

  const sendMessage = async () => {
    if (!inputText.trim() || !user || !freeChatUnlocked) return;

    await supabase.from('messages').insert({
      chat_room_id: matchId,
      sender_id: user.id,
      content: inputText.trim(),
      type: 'text',
    });

    setInputText('');
  };

  const renderMessage = ({ item }: { item: Message }) => {
    const isMe = item.sender_id === user?.id;
    const isSystem = item.type === 'system';

    if (isSystem) {
      return (
        <View style={styles.systemMessage}>
          <Text style={styles.systemText}>{item.content}</Text>
        </View>
      );
    }

    return (
      <View style={[styles.bubble, isMe ? styles.bubbleMe : styles.bubbleThem]}>
        <Text style={[styles.bubbleText, isMe ? styles.bubbleTextMe : styles.bubbleTextThem]}>
          {item.content}
        </Text>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={90}
    >
      {/* Card section */}
      {currentCard && (
        <View style={styles.cardSection}>
          <Text style={styles.cardLabel}>
            Conversation Card {cardsCompleted + 1} of 5
          </Text>
          <View style={styles.card}>
            <Text style={styles.cardPrompt}>{currentCard.prompt}</Text>

            {currentCard.revealed ? (
              // Both revealed — show responses
              <View style={styles.revealContainer}>
                <View style={styles.revealBubble}>
                  <Text style={styles.revealLabel}>You</Text>
                  <Text style={styles.revealText}>{currentCard.my_response}</Text>
                </View>
                <View style={[styles.revealBubble, styles.revealBubblePartner]}>
                  <Text style={styles.revealLabel}>Them</Text>
                  <Text style={styles.revealText}>{currentCard.partner_response}</Text>
                </View>
              </View>
            ) : currentCard.my_response ? (
              // I've responded, waiting for partner
              <View style={styles.waitingState}>
                <Text style={styles.waitingText}>
                  Waiting for your match to answer...
                </Text>
                <Text style={styles.waitingHint}>
                  Answers reveal at the same time
                </Text>
              </View>
            ) : (
              // Haven't responded yet
              <View style={styles.cardInputContainer}>
                <TextInput
                  style={styles.cardInput}
                  placeholder="Type your answer..."
                  placeholderTextColor={Colors.slateLight}
                  value={cardInput}
                  onChangeText={setCardInput}
                  multiline
                  maxLength={200}
                />
                <Pressable
                  style={[styles.cardSubmit, !cardInput.trim() && styles.cardSubmitDisabled]}
                  onPress={submitCardResponse}
                  disabled={!cardInput.trim()}
                >
                  <Text style={styles.cardSubmitText}>Reveal</Text>
                </Pressable>
              </View>
            )}
          </View>
        </View>
      )}

      {/* Messages */}
      <FlatList
        ref={flatListRef}
        data={messages}
        renderItem={renderMessage}
        keyExtractor={(item) => item.id}
        style={styles.messageList}
        contentContainerStyle={styles.messageListContent}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd()}
      />

      {/* Input */}
      {freeChatUnlocked ? (
        <View style={styles.inputRow}>
          <TextInput
            style={styles.textInput}
            placeholder="Say something kind..."
            placeholderTextColor={Colors.slateLight}
            value={inputText}
            onChangeText={setInputText}
            multiline
            maxLength={500}
          />
          <Pressable
            style={[styles.sendButton, !inputText.trim() && styles.sendButtonDisabled]}
            onPress={sendMessage}
            disabled={!inputText.trim()}
          >
            <Text style={styles.sendButtonText}>Send</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.lockedBar}>
          <Text style={styles.lockedText}>
            Complete {3 - cardsCompleted} more card{3 - cardsCompleted !== 1 ? 's' : ''} to unlock free chat
          </Text>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.cream,
  },
  cardSection: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.earthLight,
  },
  cardLabel: {
    fontSize: 11,
    color: Colors.darkLight,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginBottom: 8,
    textAlign: 'center',
  },
  card: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    padding: 20,
    borderWidth: 2,
    borderColor: Colors.sageLight,
  },
  cardPrompt: {
    fontSize: 17,
    fontWeight: '600',
    color: Colors.dark,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 16,
  },
  cardInputContainer: {
    gap: 12,
  },
  cardInput: {
    backgroundColor: Colors.cream,
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
    color: Colors.dark,
    minHeight: 60,
    textAlignVertical: 'top',
  },
  cardSubmit: {
    backgroundColor: Colors.sage,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  cardSubmitDisabled: {
    opacity: 0.5,
  },
  cardSubmitText: {
    color: Colors.white,
    fontWeight: '700',
    fontSize: 15,
  },
  waitingState: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  waitingText: {
    fontSize: 14,
    color: Colors.slate,
    fontWeight: '500',
  },
  waitingHint: {
    fontSize: 12,
    color: Colors.darkLight,
    marginTop: 4,
    fontStyle: 'italic',
  },
  revealContainer: {
    gap: 10,
  },
  revealBubble: {
    backgroundColor: Colors.sageLight + '30',
    borderRadius: 12,
    padding: 12,
  },
  revealBubblePartner: {
    backgroundColor: Colors.earthLight + '50',
  },
  revealLabel: {
    fontSize: 11,
    color: Colors.darkLight,
    fontWeight: '600',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  revealText: {
    fontSize: 15,
    color: Colors.dark,
    lineHeight: 21,
  },
  messageList: {
    flex: 1,
  },
  messageListContent: {
    padding: 16,
    gap: 8,
  },
  bubble: {
    maxWidth: '78%',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  bubbleMe: {
    alignSelf: 'flex-end',
    backgroundColor: Colors.sage,
    borderBottomRightRadius: 4,
  },
  bubbleThem: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.white,
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: Colors.earthLight,
  },
  bubbleText: {
    fontSize: 15,
    lineHeight: 21,
  },
  bubbleTextMe: {
    color: Colors.white,
  },
  bubbleTextThem: {
    color: Colors.dark,
  },
  systemMessage: {
    alignSelf: 'center',
    paddingVertical: 6,
  },
  systemText: {
    fontSize: 12,
    color: Colors.darkLight,
    fontStyle: 'italic',
  },
  inputRow: {
    flexDirection: 'row',
    padding: 12,
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.earthLight,
    backgroundColor: Colors.white,
    alignItems: 'flex-end',
  },
  textInput: {
    flex: 1,
    backgroundColor: Colors.cream,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 15,
    color: Colors.dark,
    maxHeight: 100,
  },
  sendButton: {
    backgroundColor: Colors.sage,
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
  sendButtonText: {
    color: Colors.white,
    fontWeight: '700',
    fontSize: 14,
  },
  lockedBar: {
    padding: 16,
    backgroundColor: Colors.earthLight + '50',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: Colors.earthLight,
  },
  lockedText: {
    fontSize: 13,
    color: Colors.slate,
    fontWeight: '500',
  },
});
