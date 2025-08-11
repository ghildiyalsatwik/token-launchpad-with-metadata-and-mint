import TokenLaunchpad from './components/TokenLaunchpad'
import "@solana/wallet-adapter-react-ui/styles.css"
import { ConnectionContext, ConnectionProvider, WalletProvider } from "@solana/wallet-adapter-react"
import { WalletModalProvider, WalletMultiButton, WalletDisconnectButton } from '@solana/wallet-adapter-react-ui'
import { useState } from 'react'

function App() {

  const [mintAddress, setMintAddress] = useState("")

  const [isMinted, setIsMinted] = useState(false)

  return (

    <ConnectionProvider endpoint={"https://api.devnet.solana.com"}>

      <WalletProvider wallets={[]} autoConnect>

        <WalletModalProvider>

          {!isMinted && <div>
            
            <WalletMultiButton></WalletMultiButton>

            <WalletDisconnectButton></WalletDisconnectButton>
          
          </div>}

          <TokenLaunchpad mintAddress={mintAddress} setMintAddress={setMintAddress} isMinted={isMinted} setIsMinted={setIsMinted}></TokenLaunchpad>

        </WalletModalProvider>
      
      </WalletProvider>


    </ConnectionProvider>

  )
}

export default App
